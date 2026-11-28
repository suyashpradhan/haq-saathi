import { z } from "zod";
import { fromSpeechLocale, toSpeechLocale } from "../speechLanguage";
import type { AudioInput, SpeechToText, SttHint, SttResult } from "./types";

// https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe (checked 2026-11-29)
const ENDPOINT = "https://api.sarvam.ai/speech-to-text";
const MODEL = "saaras:v4";
const TIMEOUT_MS = 15_000;
/** Sarvam reports no transcript confidence; when it names the language itself, assume this. */
const DEFAULT_CONFIDENCE = 0.85;

const SarvamResponse = z.object({
  transcript: z.string(),
  language_code: z.string().nullable().optional(),
  language_probability: z.number().min(0).max(1).nullable().optional(),
});

/** Sarvam saaras: Indian languages and Hindi-English code-mixing in one model. */
export class SarvamSTT implements SpeechToText {
  readonly name = "sarvam" as const;

  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async transcribe(audio: AudioInput | null, hint: SttHint): Promise<SttResult> {
    const fail = (kind: "empty" | "timeout" | "http", message: string): SttResult => ({
      ok: false,
      error: { kind, message },
      provider: this.name,
    });
    if (!audio || audio.bytes.byteLength === 0) return fail("empty", "no audio received");

    const form = new FormData();
    const blob = new Blob([new Uint8Array(audio.bytes)], { type: audio.mimeType });
    form.append("file", blob, audio.fileName ?? "speech.webm");
    form.append("model", MODEL);
    form.append("mode", "transcribe");
    form.append("language_code", hint.language ? toSpeechLocale(hint.language) : "unknown");

    let response: Response;
    try {
      response = await this.fetchImpl(ENDPOINT, {
        method: "POST",
        headers: { "api-subscription-key": this.apiKey },
        body: form,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (e) {
      const timedOut = e instanceof DOMException && e.name === "TimeoutError";
      return fail(
        timedOut ? "timeout" : "http",
        timedOut ? "speech service timed out" : "could not reach Sarvam",
      );
    }
    if (!response.ok) return fail("http", `Sarvam error ${response.status}`);

    const parsed = SarvamResponse.safeParse(await response.json().catch(() => null));
    if (!parsed.success) return fail("http", "unexpected Sarvam response");
    const text = parsed.data.transcript.trim();
    if (!text) return fail("empty", "nothing was heard");

    return {
      ok: true,
      text,
      language: fromSpeechLocale(parsed.data.language_code, text),
      confidence: parsed.data.language_probability ?? DEFAULT_CONFIDENCE,
      provider: this.name,
    };
  }
}
