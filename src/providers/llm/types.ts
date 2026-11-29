import type { ZodType } from "zod";

export type LlmTask = "extract" | "reply" | "witness" | "script" | "summary";

export type LlmPrompt = {
  task: LlmTask;
  system: string;
  user: string;
  maxTokens?: number;
  /** A tighter limit for this call, so a slow answer falls back to a template in time. */
  timeoutMs?: number;
  /** Demo mode only: which cached answer the fixture provider returns. */
  fixtureKey?: string;
};

export type LlmErrorKind =
  "not_configured" | "timeout" | "http" | "refused" | "invalid_output" | "fixture_missing";

export type LlmError = { kind: LlmErrorKind; message: string; status?: number };

export type LlmResult<T> =
  | { ok: true; value: T; attempts: number; provider: string }
  | { ok: false; error: LlmError; attempts: number; provider: string };

/**
 * The LLM only extracts, phrases and translates (CLAUDE.md section 5.1).
 * json() never throws: every failure comes back as a typed LlmError.
 */
export interface LLM {
  readonly name: "anthropic" | "openai" | "sarvam" | "fixture";
  json<T>(prompt: LlmPrompt, schema: ZodType<T>): Promise<LlmResult<T>>;
}

export const DEFAULT_TIMEOUT_MS = 20_000;
export const DEFAULT_MAX_TOKENS = 2_000;
