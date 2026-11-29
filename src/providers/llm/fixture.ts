import type { LLM, LlmResult } from "./types";

/**
 * Keyless mode: no model at all. Extraction uses plain word rules instead
 * (src/extraction/matcher.ts) and every reply falls back to its template,
 * exactly as it would when a real model is down.
 */
export class FixtureLLM implements LLM {
  readonly name = "fixture" as const;

  json<T>(): Promise<LlmResult<T>> {
    return Promise.resolve({
      ok: false,
      error: { kind: "fixture_missing", message: "no model key set" },
      attempts: 0,
      provider: this.name,
    });
  }
}
