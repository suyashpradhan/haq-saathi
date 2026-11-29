"use client";

import type { z } from "zod";
import type { CaseState } from "@/domain/caseState";
import type { FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import {
  CaseResponse,
  CreateCaseResponse,
  ErrorResponse,
  StreamResultLine,
  TranscribeResponse,
  TtsView,
  TurnProgressEvent,
  TurnResponse,
} from "@/server/schemas";

type WithState<T> = Omit<T, "state"> & { state: CaseState };
export type CaseView = WithState<z.infer<typeof CaseResponse>>;
export type TurnView = WithState<z.infer<typeof TurnResponse>>;
export type CreatedCase = WithState<z.infer<typeof CreateCaseResponse>>;
export type TtsSource = z.infer<typeof TtsView>;
export type TurnProgress = z.infer<typeof TurnProgressEvent>;

export type ApiFailure = { ok: false; kind: "not_heard" | "use_browser" | "network" | "error" };
export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

/** A status and body, from a plain response or the last line of a stream. */
function interpret<T>(status: number, body: unknown, schema: z.ZodType<T>): ApiResult<T> {
  if (status >= 200 && status < 300) {
    const parsed = schema.safeParse(body);
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, kind: "error" };
  }
  if (status === 422) {
    const heard = TranscribeResponse.safeParse(body);
    if (heard.success && !heard.data.ok && heard.data.fallback === "browser") {
      return { ok: false, kind: "use_browser" };
    }
    return { ok: false, kind: "not_heard" };
  }
  return { ok: false, kind: ErrorResponse.safeParse(body).success ? "error" : "network" };
}

async function call<T>(
  url: string,
  init: RequestInit,
  schema: z.ZodType<T>,
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    return { ok: false, kind: "network" };
  }
  const body: unknown = await res.json().catch(() => null);
  return interpret(res.status, body, schema);
}

const NDJSON = "application/x-ndjson";

/**
 * A turn with progress: the server sends what it heard and when it has
 * understood, one JSON line each, then the full answer as the last line.
 */
async function callTurn(
  url: string,
  init: RequestInit,
  onProgress?: (p: TurnProgress) => void,
): Promise<ApiResult<z.infer<typeof TurnResponse>>> {
  if (!onProgress) return call(url, init, TurnResponse);
  const headers = new Headers(init.headers);
  headers.set("accept", NDJSON);
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers });
  } catch {
    return { ok: false, kind: "network" };
  }
  if (!(res.headers.get("content-type") ?? "").includes(NDJSON) || !res.body) {
    return interpret(res.status, await res.json().catch(() => null), TurnResponse);
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let newline: number;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const line: unknown = JSON.parse(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        const result = StreamResultLine.safeParse(line);
        if (result.success) return interpret(result.data.status, result.data.body, TurnResponse);
        const progress = TurnProgressEvent.safeParse(line);
        if (progress.success) onProgress(progress.data);
      }
    }
  } catch {
    return { ok: false, kind: "network" };
  }
  // The connection closed before the answer arrived.
  return { ok: false, kind: "network" };
}

type OnProgress = ((p: TurnProgress) => void) | undefined;

/**
 * CaseStateSchema checks every fact value against its own key's schema, but
 * Zod cannot express that link in the inferred type; this is where we narrow it.
 */
function typed<T extends { state: unknown }>(res: ApiResult<T>): ApiResult<WithState<T>> {
  return res.ok ? { ok: true, data: { ...res.data, state: res.data.state as CaseState } } : res;
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  createCase: async () => typed(await call("/api/cases", json({}), CreateCaseResponse)),
  getCase: async (caseId: string) =>
    typed(await call(`/api/cases/${encodeURIComponent(caseId)}`, { method: "GET" }, CaseResponse)),
  sayText: async (
    caseId: string,
    text: string,
    inputMode: "text" | "voice" | "flow",
    language?: Language,
    onProgress?: OnProgress,
  ) => typed(await callTurn("/api/turn", json({ caseId, text, inputMode, language }), onProgress)),
  sayAudio: async (caseId: string, audio: Blob, language?: Language, onProgress?: OnProgress) => {
    const form = new FormData();
    form.set("caseId", caseId);
    form.set("inputMode", "voice");
    if (language) form.set("language", language);
    form.set("audio", audio, audio.type.includes("mp4") ? "speech.m4a" : "speech.webm");
    return typed(await callTurn("/api/turn", { method: "POST", body: form }, onProgress));
  },
  confirm: async (caseId: string, factKey: FactKey, answer: "yes" | "no") =>
    typed(await call("/api/confirm", json({ caseId, factKey, answer }), TurnResponse)),
};

/** Voice for any text: an audio clip when a speech service is set up, else the browser's voice. */
export async function fetchSpeech(text: string, language: Language): Promise<TtsSource | null> {
  try {
    const res = await fetch("/api/tts", json({ text, language }));
    if (!res.ok) return null;
    if ((res.headers.get("content-type") ?? "").startsWith("audio/")) {
      return { mode: "audio", url: URL.createObjectURL(await res.blob()) };
    }
    const parsed = TtsView.safeParse(await res.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
