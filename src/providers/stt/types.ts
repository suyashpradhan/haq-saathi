import type { Language } from "@/domain/language";

export type AudioInput = { bytes: Uint8Array; mimeType: string; fileName?: string };

export type SttHint = {
  /** What the user is probably speaking, if the UI knows. Omit to auto-detect. */
  language?: Language;
  /** Demo mode only: which bundled transcript to return. */
  fixtureKey?: string;
};

export type SttErrorKind = "client_side" | "empty" | "timeout" | "http" | "fixture_missing";

export type SttResult =
  | {
      ok: true;
      text: string;
      language: Language;
      /** 0-1. Sarvam gives language confidence only; we use it as a floor signal. */
      confidence: number;
      provider: string;
      /** Demo mode: the id of the bundled turn this transcript belongs to. */
      fixtureId?: string;
    }
  | { ok: false; error: { kind: SttErrorKind; message: string }; provider: string };

export interface SpeechToText {
  readonly name: "sarvam" | "browser" | "fixture";
  transcribe(audio: AudioInput | null, hint: SttHint): Promise<SttResult>;
}
