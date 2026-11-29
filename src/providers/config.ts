import { z } from "zod";

export type LlmProviderName = "anthropic" | "openai" | "sarvam" | "fixture";
export type SpeechProviderName = "sarvam" | "browser" | "fixture";

export type ProviderConfig = {
  llm: LlmProviderName;
  stt: SpeechProviderName;
  tts: SpeechProviderName;
  anthropic: { apiKey: string; model: string } | null;
  openai: { apiKey: string; model: string } | null;
  sarvam: { apiKey: string; model: string } | null;
  /** Why a requested provider was not used, for the "key not set" chip. */
  notes: string[];
};

const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-5";
const DEFAULT_OPENAI_MODEL = "gpt-5-mini";
const DEFAULT_SARVAM_MODEL = "sarvam-105b";

const Env = z.object({
  LLM_PROVIDER: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().optional(),
  SARVAM_API_KEY: z.string().optional(),
  SARVAM_MODEL: z.string().optional(),
});

const clean = (v: string | undefined) => v?.trim() || undefined;

/**
 * Picks providers from the environment. Every key is optional: a missing key
 * falls back to the fixture LLM or the browser's own voice, never a crash.
 */
export function readProviderConfig(
  env: Record<string, string | undefined> = process.env,
): ProviderConfig {
  const e = Env.parse(env);
  const anthropicKey = clean(e.ANTHROPIC_API_KEY);
  const openaiKey = clean(e.OPENAI_API_KEY);
  const sarvamKey = clean(e.SARVAM_API_KEY);
  const requested = clean(e.LLM_PROVIDER)?.toLowerCase();
  const notes: string[] = [];

  let llm: LlmProviderName;
  if (requested === "fixture") llm = "fixture";
  else if (requested === "anthropic") llm = anthropicKey ? "anthropic" : "fixture";
  else if (requested === "openai") llm = openaiKey ? "openai" : "fixture";
  else if (requested === "sarvam") llm = sarvamKey ? "sarvam" : "fixture";
  else llm = anthropicKey ? "anthropic" : openaiKey ? "openai" : sarvamKey ? "sarvam" : "fixture";

  if (requested && !["anthropic", "openai", "sarvam", "fixture"].includes(requested)) {
    notes.push(`LLM_PROVIDER=${requested} is not known; choosing from the keys that are set.`);
  } else if (requested && requested !== llm) {
    notes.push(`LLM_PROVIDER=${requested} but its key is not set; using demo answers.`);
  }
  if (!sarvamKey) notes.push("SARVAM_API_KEY is not set; using the browser's voice.");

  return {
    llm,
    stt: sarvamKey ? "sarvam" : "browser",
    tts: sarvamKey ? "sarvam" : "browser",
    anthropic: anthropicKey
      ? { apiKey: anthropicKey, model: clean(e.ANTHROPIC_MODEL) ?? DEFAULT_ANTHROPIC_MODEL }
      : null,
    openai: openaiKey
      ? { apiKey: openaiKey, model: clean(e.OPENAI_MODEL) ?? DEFAULT_OPENAI_MODEL }
      : null,
    sarvam: sarvamKey
      ? { apiKey: sarvamKey, model: clean(e.SARVAM_MODEL) ?? DEFAULT_SARVAM_MODEL }
      : null,
    notes,
  };
}

export type ProviderStatus = {
  /** The chip: "live" when a real speech service is on, else "demo". */
  voice: "live" | "demo";
  llm: LlmProviderName;
  stt: SpeechProviderName;
  tts: SpeechProviderName;
  notes: string[];
};

export function providerStatus(
  config: ProviderConfig,
  opts: { demo?: boolean } = {},
): ProviderStatus {
  // A demo case replays bundled answers; only its voice can be live.
  const llm = opts.demo ? "fixture" : config.llm;
  const stt = opts.demo ? "fixture" : config.stt;
  return {
    voice: config.tts === "sarvam" || stt === "sarvam" ? "live" : "demo",
    llm,
    stt,
    tts: config.tts,
    notes: config.notes,
  };
}
