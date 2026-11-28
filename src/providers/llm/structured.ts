import type { ZodType } from "zod";
import type { LlmError, LlmResult } from "./types";

/** One model answer: its text, plus whatever the provider needs to continue the conversation. */
export type Completion<Raw> = { text: string; raw: Raw };

export type Conversation<Raw> = {
  first(): Promise<Completion<Raw>>;
  /** Asks again, showing the model its previous answer and what was wrong with it. */
  retry(previous: Completion<Raw>, feedback: string): Promise<Completion<Raw>>;
};

/** A provider failure that should end the attempt (timeouts, HTTP errors, refusals). */
export class ProviderCallError extends Error {
  constructor(readonly error: LlmError) {
    super(error.message);
    this.name = "ProviderCallError";
  }
}

/** Pulls the JSON object out of a reply, tolerating ```json fences and stray prose. */
export function parseJsonObject(text: string): unknown {
  const unfenced = text.replace(/```(?:json)?/gi, "").trim();
  const start = unfenced.indexOf("{");
  const end = unfenced.lastIndexOf("}");
  if (start === -1 || end <= start) throw new SyntaxError("no JSON object in the reply");
  return JSON.parse(unfenced.slice(start, end + 1)) as unknown;
}

function check<T>(
  schema: ZodType<T>,
  text: string,
): { ok: true; value: T } | { ok: false; why: string } {
  let data: unknown;
  try {
    data = parseJsonObject(text);
  } catch (e) {
    return { ok: false, why: `The reply was not valid JSON (${(e as Error).message}).` };
  }
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, value: result.data };
  const issues = result.error.issues
    .slice(0, 8)
    .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("; ");
  return { ok: false, why: `The JSON did not match the schema: ${issues}.` };
}

/**
 * Structured output with one retry (docs/PROMPTS.md): ask, validate with Zod,
 * on failure ask once more with the validation error, then give up with a
 * typed failure so the caller can fall back to a template.
 */
export async function runStructured<T, Raw>(
  provider: string,
  schema: ZodType<T>,
  conversation: Conversation<Raw>,
): Promise<LlmResult<T>> {
  let attempts = 0;
  try {
    attempts++;
    const first = await conversation.first();
    const firstCheck = check(schema, first.text);
    if (firstCheck.ok) return { ok: true, value: firstCheck.value, attempts, provider };

    attempts++;
    const second = await conversation.retry(
      first,
      `${firstCheck.why} Return only the corrected JSON object, nothing else.`,
    );
    const secondCheck = check(schema, second.text);
    if (secondCheck.ok) return { ok: true, value: secondCheck.value, attempts, provider };
    return {
      ok: false,
      error: { kind: "invalid_output", message: secondCheck.why },
      attempts,
      provider,
    };
  } catch (e) {
    const error: LlmError =
      e instanceof ProviderCallError
        ? e.error
        : { kind: "http", message: e instanceof Error ? e.message : "unknown provider error" };
    return { ok: false, error, attempts, provider };
  }
}
