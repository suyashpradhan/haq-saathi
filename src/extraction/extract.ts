import type { CaseState } from "@/domain/caseState";
import type { FactPatch } from "@/domain/events";
import type { FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import type { LLM, LlmError } from "@/providers/llm";
import { buildExtractorUser, EXTRACTOR_SYSTEM } from "./prompts";
import { ExtractorOutput, toFactPatches, type DistressLevel, type DroppedFact } from "./schema";

export type ExtractionInput = {
  /** Already redacted. */
  utterance: string;
  state: CaseState;
  now: Date;
  turnId: string;
  fixtureKey?: string;
};

export type Extraction =
  | {
      ok: true;
      patches: FactPatch[];
      userSaidUnknown: FactKey[];
      language: Language;
      distressLevel: DistressLevel;
      dropped: DroppedFact[];
    }
  | { ok: false; error: LlmError };

/** Facts as the extractor needs them: value, status and confidence, no provenance noise. */
export function caseStateForPrompt(state: CaseState): string {
  const facts = Object.fromEntries(
    Object.entries(state.facts).map(([key, fact]) => [
      key,
      { value: fact.value, status: fact.status, confidence: fact.confidence },
    ]),
  );
  return JSON.stringify(facts);
}

/** India time as an ISO string with +05:30, the way people tell the time. */
export function istIso(date: Date): string {
  const shifted = new Date(date.getTime() + 330 * 60 * 1000);
  return `${shifted.toISOString().slice(0, 19)}+05:30`;
}

export async function extractFacts(llm: LLM, input: ExtractionInput): Promise<Extraction> {
  const result = await llm.json(
    {
      task: "extract",
      system: EXTRACTOR_SYSTEM,
      user: buildExtractorUser({
        nowIso: istIso(input.now),
        pendingFactKey: input.state.pendingQuestion?.factKey ?? null,
        caseStateJson: caseStateForPrompt(input.state),
        turnId: input.turnId,
        redactedTranscript: input.utterance,
      }),
      maxTokens: 2_000,
      ...(input.fixtureKey ? { fixtureKey: input.fixtureKey } : {}),
    },
    ExtractorOutput,
  );
  if (!result.ok) return { ok: false, error: result.error };

  const { patches, dropped } = toFactPatches(result.value, input.utterance);
  // "Nahi pata" only counts for facts we do not already have.
  const userSaidUnknown = result.value.userSaidUnknown.filter(
    (key) => !patches.some((p) => p.key === key),
  );
  return {
    ok: true,
    patches,
    userSaidUnknown,
    language: result.value.language,
    distressLevel: result.value.distressLevel,
    dropped,
  };
}
