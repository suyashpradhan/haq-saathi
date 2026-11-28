import { z } from "zod";
import type { Language } from "@/domain/language";
import { toSpeechLocale } from "../speechLanguage";
import type { TextToSpeech, TtsResult } from "./types";

// https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert (checked 2026-11-29)
const ENDPOINT = "https://api.sarvam.ai/text-to-speech";
const MODEL = "bulbul:v3";
/** A calm female voice; bulbul:v3 speakers are lowercase names. */
const SPEAKER = "priya";
const MAX_CHARS = 2_500;
const TIMEOUT_MS = 15_000;

const SarvamResponse = z.object({ audios: z.array(z.string().min(1)).min(1) });

export class SarvamTTS implements TextToSpeech {
  readonly name = "sarvam" as const;

  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async speak(text: string, language: Language): Promise<TtsResult> {
    const locale = toSpeechLocale(language);
    const fallback = (reason: string): TtsResult => ({
      kind: "browser",
      locale,
      provider: this.name,
      reason,
    });

    let response: Response;
    try {
      response = await this.fetchImpl(ENDPOINT, {
        method: "POST",
        headers: { "api-subscription-key": this.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.slice(0, MAX_CHARS),
          language_code: locale,
          model: MODEL,
          speaker: SPEAKER,
          pace: 0.95,
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      return fallback("voice service unreachable");
    }
    if (!response.ok) return fallback(`voice service error ${response.status}`);

    const parsed = SarvamResponse.safeParse(await response.json().catch(() => null));
    const audio = parsed.success ? parsed.data.audios[0] : undefined;
    if (!audio) return fallback("unexpected voice service response");
    return {
      kind: "audio",
      bytes: new Uint8Array(Buffer.from(audio, "base64")),
      mimeType: "audio/wav",
      provider: this.name,
    };
  }
}
