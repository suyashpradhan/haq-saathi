import type { ZodType } from "zod";
import { runStructured } from "./structured";
import type { LLM, LlmPrompt, LlmResult } from "./types";

/**
 * Keyless demo mode: returns cached model answers by fixture key, through the
 * same validation path as the real providers. A missing key is a typed failure,
 * so the caller falls back exactly as it would when a real LLM is down.
 */
export class FixtureLLM implements LLM {
  readonly name = "fixture" as const;

  constructor(private readonly answers: ReadonlyMap<string, unknown>) {}

  async json<T>(prompt: LlmPrompt, schema: ZodType<T>): Promise<LlmResult<T>> {
    const answer =
      prompt.fixtureKey === undefined ? undefined : this.answers.get(prompt.fixtureKey);
    if (answer === undefined) {
      return {
        ok: false,
        error: {
          kind: "fixture_missing",
          message: `no demo answer for ${prompt.fixtureKey ?? `this ${prompt.task}`}`,
        },
        attempts: 0,
        provider: this.name,
      };
    }
    const text = JSON.stringify(answer);
    return runStructured(this.name, schema, {
      first: () => Promise.resolve({ text, raw: text }),
      retry: (previous) => Promise.resolve(previous),
    });
  }
}
