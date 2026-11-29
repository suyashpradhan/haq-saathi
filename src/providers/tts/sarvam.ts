import { z } from "zod";
import type { Language } from "@/domain/language";
import { toSpeechLocale } from "../speechLanguage";
import type { TextToSpeech, TtsResult } from "./types";

// https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert (checked 2026-11-29)
const ENDPOINT = "https://api.sarvam.ai/text-to-speech";
// https://docs.sarvam.ai/api-reference/text/transliterate-text (checked 2026-11-29)
const TRANSLITERATE = "https://api.sarvam.ai/transliterate";
const MODEL = "bulbul:v3";
/** A warm, calm female voice; bulbul:v3 speakers are lowercase names. */
const SPEAKER = "priya";
const MAX_CHARS = 2_500;
const TRANSLITERATE_MAX = 1_000;
const TIMEOUT_MS = 20_000;

const SarvamResponse = z.object({ audios: z.array(z.string().min(1)).min(1) });
const TransliterateResponse = z.object({ transliterated_text: z.string().min(1) });

const LATIN = /[A-Za-z]/;

export class SarvamTTS implements TextToSpeech {
  readonly name = "sarvam" as const;

  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  /**
   * Sarvam's voice sounds most human when Hindi words are in Devanagari, so
   * Hinglish in Roman letters is transliterated first. Any failure keeps the
   * original text: a slightly worse voice beats no voice.
   */
  private async toDevanagari(text: string): Promise<string> {
    const pieces = text.match(new RegExp(`[^.!?]{1,${TRANSLITERATE_MAX - 20}}[.!?]*`, "g")) ?? [
      text,
    ];
    const out: string[] = [];
    for (const piece of pieces) {
      if (!LATIN.test(piece)) {
        out.push(piece);
        continue;
      }
      try {
        const res = await this.fetchImpl(TRANSLITERATE, {
          method: "POST",
          headers: { "api-subscription-key": this.apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            input: piece,
            source_language_code: "en-IN",
            target_language_code: "hi-IN",
            spoken_form: true,
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        const parsed = TransliterateResponse.safeParse(await res.json().catch(() => null));
        out.push(res.ok && parsed.success ? parsed.data.transliterated_text : piece);
      } catch {
        out.push(piece);
      }
    }
    // Spoken-form numbers come back as English "रुपीज़"; families say "रुपये".
    return out
      .join(" ")
      .replace(/रुपीज़|रुपीज/g, "रुपये")
      .replace(/\s+/g, " ")
      .trim();
  }

  private async convert(text: string, locale: string, codec: "mp3" | "wav") {
    return this.fetchImpl(ENDPOINT, {
      method: "POST",
      headers: { "api-subscription-key": this.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        text: text.slice(0, MAX_CHARS),
        language_code: locale,
        model: MODEL,
        speaker: SPEAKER,
        pace: 1,
        speech_sample_rate: 24000,
        ...(codec === "mp3" ? { output_audio_codec: "mp3" } : {}),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }

  async speak(text: string, language: Language): Promise<TtsResult> {
    const locale = toSpeechLocale(language);
    const fallback = (reason: string): TtsResult => ({
      kind: "browser",
      locale,
      provider: this.name,
      reason,
    });

    const spoken =
      language === "hinglish" || (language === "hi" && LATIN.test(text))
        ? await this.toDevanagari(text)
        : text;

    let response: Response;
    let codec: "mp3" | "wav" = "mp3";
    try {
      response = await this.convert(spoken, locale, codec);
      // An older account or model may not offer mp3; wav always works.
      if (response.status === 400) {
        codec = "wav";
        response = await this.convert(spoken, locale, codec);
      }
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
      mimeType: codec === "mp3" ? "audio/mpeg" : "audio/wav",
      provider: this.name,
    };
  }
}
