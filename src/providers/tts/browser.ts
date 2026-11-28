import type { Language } from "@/domain/language";
import { toSpeechLocale } from "../speechLanguage";
import type { TextToSpeech, TtsResult } from "./types";

/** Marker for the client-side path: the page uses speechSynthesis. */
export class BrowserTTS implements TextToSpeech {
  readonly name: "browser" | "fixture" = "browser";

  speak(_text: string, language: Language): Promise<TtsResult> {
    return Promise.resolve({
      kind: "browser",
      locale: toSpeechLocale(language),
      provider: this.name,
    });
  }
}

/** Demo mode speaks with the browser's own voice, so it is deterministic and free. */
export class FixtureTTS extends BrowserTTS {
  override readonly name = "fixture" as const;
}
