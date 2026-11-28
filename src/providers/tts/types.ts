import type { Language } from "@/domain/language";
import type { SpeechLocale } from "../speechLanguage";

export type TtsResult =
  | { kind: "audio"; bytes: Uint8Array; mimeType: string; provider: string }
  /** The page speaks the text itself with speechSynthesis in this locale. */
  | { kind: "browser"; locale: SpeechLocale; provider: string; reason?: string };

/** speak() never throws: if the voice service fails, the browser speaks instead. */
export interface TextToSpeech {
  readonly name: "sarvam" | "browser" | "fixture";
  speak(text: string, language: Language): Promise<TtsResult>;
}
