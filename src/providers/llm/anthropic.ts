import Anthropic from "@anthropic-ai/sdk";
import type { ZodType } from "zod";
import { ProviderCallError, runStructured, type Completion } from "./structured";
import {
  DEFAULT_MAX_TOKENS,
  DEFAULT_TIMEOUT_MS,
  type LLM,
  type LlmPrompt,
  type LlmResult,
} from "./types";

type Message = Anthropic.Beta.BetaMessage;

function toCallError(e: unknown): ProviderCallError {
  if (e instanceof Anthropic.APIConnectionTimeoutError) {
    return new ProviderCallError({ kind: "timeout", message: "Claude did not answer in time" });
  }
  if (e instanceof Anthropic.APIError) {
    return new ProviderCallError({
      kind: "http",
      message: `Claude API error ${e.status ?? ""}`.trim(),
      ...(e.status ? { status: e.status } : {}),
    });
  }
  return new ProviderCallError({
    kind: "http",
    message: e instanceof Error ? e.message : "Claude call failed",
  });
}

export class AnthropicLLM implements LLM {
  readonly name = "anthropic" as const;
  private readonly client: Anthropic;

  constructor(
    apiKey: string,
    private readonly model: string,
    private readonly timeoutMs = DEFAULT_TIMEOUT_MS,
  ) {
    this.client = new Anthropic({ apiKey, timeout: timeoutMs, maxRetries: 1 });
  }

  private async send(prompt: LlmPrompt, messages: Anthropic.Beta.BetaMessageParam[]) {
    let message: Message;
    try {
      message = await this.client.beta.messages.create(
        {
          model: this.model,
          max_tokens: prompt.maxTokens ?? DEFAULT_MAX_TOKENS,
          system: prompt.system,
          messages,
          // Short extraction and phrasing jobs: low effort keeps a turn near the 4 s target.
          output_config: { effort: "low" },
          // If a safety classifier declines, the API re-runs the request on a fallback model.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        },
        // With a turn deadline there is no time for the SDK's own retry.
        prompt.timeoutMs ? { timeout: prompt.timeoutMs, maxRetries: 0 } : undefined,
      );
    } catch (e) {
      throw toCallError(e);
    }
    if (message.stop_reason === "refusal") {
      throw new ProviderCallError({ kind: "refused", message: "Claude declined this request" });
    }
    const text = message.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("");
    return { text, raw: message } satisfies Completion<Message>;
  }

  json<T>(prompt: LlmPrompt, schema: ZodType<T>): Promise<LlmResult<T>> {
    const user: Anthropic.Beta.BetaMessageParam = { role: "user", content: prompt.user };
    return runStructured(this.name, schema, {
      first: () => this.send(prompt, [user]),
      // The earlier answer goes back unchanged, thinking blocks included.
      retry: (previous, feedback) =>
        this.send(prompt, [
          user,
          { role: "assistant", content: previous.raw.content },
          { role: "user", content: feedback },
        ]),
    });
  }
}
