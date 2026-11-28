import type { ZodType } from "zod";
import { CaseNotFoundError } from "@/db/eventStore";
import type { AudioInput } from "@/providers/stt";
import type { TtsResult } from "@/providers/tts";
import { putClip } from "./audioCache";
import type { TtsView } from "./schemas";

export class BadRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BadRequestError";
  }
}

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

/** Gentle, user-facing words; the details go to the server log, never the screen. */
const SORRY = "Kuch gadbad ho gayi. Thodi der mein phir koshish kijiye.";
export const NOT_HEARD = "Kuch sunai nahi diya, phir se boliye.";

function errorJson(status: number, error: string, message: string): Response {
  return Response.json({ error, message }, { status });
}

/** Runs a handler and turns every failure into a calm JSON error. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof BadRequestError) return errorJson(400, "bad_request", e.message);
    if (e instanceof CaseNotFoundError)
      return errorJson(404, "case_not_found", "Yeh case nahi mila.");
    console.error("[api]", e);
    return errorJson(500, "server_error", SORRY);
  }
}

export async function readJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new BadRequestError("Body must be JSON.");
  }
  return parseOrBadRequest(schema, body);
}

export function parseOrBadRequest<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const first = result.error.issues[0];
    throw new BadRequestError(
      first ? `${first.path.join(".") || "body"}: ${first.message}` : "Invalid input.",
    );
  }
  return result.data;
}

/** Validates what we send, too: a response that breaks its schema is our bug, not the user's. */
export function reply<T>(schema: ZodType<T>, data: unknown, init?: ResponseInit): Response {
  return Response.json(schema.parse(data), init);
}

export async function readAudio(value: FormDataEntryValue | null): Promise<AudioInput | undefined> {
  if (value === null || typeof value === "string") return undefined;
  if (value.size > MAX_AUDIO_BYTES) throw new BadRequestError("Recording is too long.");
  return {
    bytes: new Uint8Array(await value.arrayBuffer()),
    mimeType: value.type || "audio/webm",
    fileName: value.name || "speech.webm",
  };
}

/** Optional form field as a string, or undefined. */
export function field(form: FormData, name: string): string | undefined {
  const v = form.get(name);
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

export function ttsView(result: TtsResult, text: string): TtsView {
  if (result.kind === "audio") {
    return { mode: "audio", url: `/api/tts?id=${putClip(result.bytes, result.mimeType)}` };
  }
  return { mode: "browser", locale: result.locale, text };
}
