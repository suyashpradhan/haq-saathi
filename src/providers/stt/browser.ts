import type { SpeechToText, SttResult } from "./types";

/**
 * Marker for the client-side path: with no Sarvam key, the browser's Web
 * Speech API (hi-IN / en-IN / kn-IN) transcribes and the page sends text.
 */
export class BrowserSTT implements SpeechToText {
  readonly name = "browser" as const;

  transcribe(): Promise<SttResult> {
    return Promise.resolve({
      ok: false,
      error: { kind: "client_side", message: "use the browser's speech recognition" },
      provider: this.name,
    });
  }
}
