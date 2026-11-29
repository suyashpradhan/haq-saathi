import { z, type ZodType } from "zod";
import { ProviderCallError, runStructured } from "./structured";
import {
  DEFAULT_MAX_TOKENS,
  DEFAULT_TIMEOUT_MS,
  type LLM,
  type LlmPrompt,
  type LlmResult,
} from "./types";

// https://docs.sarvam.ai/api-reference/chat/chat-completions-v1 (checked 2026-11-30)
const ENDPOINT = "https://api.sarvam.ai/v1/chat/completions";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const ChatResponse = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable(),
          refusal: z.string().nullable().optional(),
          reasoning_content: z.string().nullable().optional(),
        }),
      }),
    )
    .min(1),
});

/**
 * Sarvam's own model, built for Indian languages and Hinglish. JSON mode with
 * reasoning off keeps a turn under a second. Uses the same key as Sarvam voice.
 */
export class SarvamLLM implements LLM {
  readonly name = "sarvam" as const;

  constructor(
    private readonly apiKey: string,
    private readonly model: string,
    private readonly timeoutMs = DEFAULT_TIMEOUT_MS,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  private async send(prompt: LlmPrompt, messages: ChatMessage[]) {
    let response: Response;
    try {
      response = await this.fetchImpl(ENDPOINT, {
        method: "POST",
        headers: { "api-subscription-key": this.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: "system", content: prompt.system }, ...messages],
          response_format: { type: "json_object" },
          reasoning_effort: null,
          temperature: 0.2,
          max_tokens: prompt.maxTokens ?? DEFAULT_MAX_TOKENS,
        }),
        signal: AbortSignal.timeout(prompt.timeoutMs ?? this.timeoutMs),
      });
    } catch (e) {
      const timedOut = e instanceof DOMException && e.name === "TimeoutError";
      throw new ProviderCallError(
        timedOut
          ? { kind: "timeout", message: "Sarvam did not answer in time" }
          : { kind: "http", message: "Could not reach Sarvam" },
      );
    }
    if (!response.ok) {
      throw new ProviderCallError({
        kind: "http",
        message: `Sarvam API error ${response.status}`,
        status: response.status,
      });
    }
    const parsed = ChatResponse.safeParse(await response.json().catch(() => null));
    if (!parsed.success) {
      throw new ProviderCallError({ kind: "http", message: "Unexpected Sarvam response shape" });
    }
    const message = parsed.data.choices[0]?.message;
    if (message?.refusal) {
      throw new ProviderCallError({ kind: "refused", message: "Sarvam declined this request" });
    }
    // Reasoning is off, but a stray <think> block would break the JSON parse.
    const text = (message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
    return { text, raw: text };
  }

  json<T>(prompt: LlmPrompt, schema: ZodType<T>): Promise<LlmResult<T>> {
    const user: ChatMessage = { role: "user", content: prompt.user };
    return runStructured(this.name, schema, {
      first: () => this.send(prompt, [user]),
      retry: (previous, feedback) =>
        this.send(prompt, [
          user,
          { role: "assistant", content: previous.raw },
          { role: "user", content: feedback },
        ]),
    });
  }
}
