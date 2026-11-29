import type { Language } from "@/domain/language";
import type { SpeechToText, SttHint, SttResult } from "./types";

export type FixtureTranscript = {
  id: string;
  text: string;
  language: Language;
  /** How long the bundled recording ran, for evidence notes that have no real audio. */
  durationSec?: number;
};

/** Demo mode: returns bundled transcripts by key, whatever audio arrives. */
export class FixtureSTT implements SpeechToText {
  readonly name = "fixture" as const;

  constructor(private readonly transcripts: ReadonlyMap<string, FixtureTranscript>) {}

  transcribe(_audio: unknown, hint: SttHint): Promise<SttResult> {
    const found = hint.fixtureKey === undefined ? undefined : this.transcripts.get(hint.fixtureKey);
    if (!found) {
      return Promise.resolve({
        ok: false,
        error: { kind: "fixture_missing", message: "no more demo recordings" },
        provider: this.name,
      });
    }
    return Promise.resolve({
      ok: true,
      text: found.text,
      language: found.language,
      confidence: 0.95,
      provider: this.name,
      fixtureId: found.id,
    });
  }
}
