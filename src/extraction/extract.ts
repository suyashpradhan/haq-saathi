import type { CaseState } from "@/domain/caseState";
import type { FactPatch } from "@/domain/events";
import type { FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import type { LLM, LlmError } from "@/providers/llm";
import { matchStory } from "./matcher";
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

const PAST_TIMES = new Set<FactKey>(["accidentTime", "hospitalAdmissionTime"]);
const DAY_MS = 24 * 60 * 60 * 1000;
/** A few minutes of slack for "abhi abhi" and clock drift. */
const FUTURE_SLACK_MS = 15 * 60 * 1000;

/**
 * Accidents and admissions have already happened. A model that reads
 * "raat 9:40" as tonight gets moved back a day, so a clock never runs from the
 * future.
 */
function pastOnly(patch: FactPatch, now: Date): FactPatch {
  if (!PAST_TIMES.has(patch.key) || typeof patch.value !== "string") return patch;
  const at = Date.parse(patch.value);
  if (Number.isNaN(at) || at <= now.getTime() + FUTURE_SLACK_MS) return patch;
  const back = at - Math.ceil((at - now.getTime() - FUTURE_SLACK_MS) / DAY_MS) * DAY_MS;
  return { ...patch, value: istIso(new Date(back)) } as FactPatch;
}

/**
 * "Raat 12:30" after a 9:40 PM accident is the next date. If the model put the
 * admission before the accident, move it a day on, as long as that is not in
 * the future.
 */
function afterAccident(patches: FactPatch[], state: CaseState, now: Date): FactPatch[] {
  const accidentValue =
    patches.find((p) => p.key === "accidentTime")?.value ?? state.facts.accidentTime?.value;
  const accident = typeof accidentValue === "string" ? Date.parse(accidentValue) : NaN;
  if (Number.isNaN(accident)) return patches;
  return patches.map((p) => {
    if (p.key !== "hospitalAdmissionTime" || typeof p.value !== "string") return p;
    const at = Date.parse(p.value);
    if (Number.isNaN(at) || at >= accident) return p;
    const next = at + DAY_MS;
    return next >= accident && next <= now.getTime() + FUTURE_SLACK_MS
      ? ({ ...p, value: istIso(new Date(next)) } as FactPatch)
      : p;
  });
}

/**
 * "Partial" means part of the number is known. "Safed truck bhaag gaya" with no
 * number is a vehicle nobody can trace yet, so it is "no".
 */
function partialNeedsNumber(patches: FactPatch[], state: CaseState): FactPatch[] {
  const hasNumber =
    patches.some((p) => p.key === "offendingVehicleNumber") ||
    state.facts.offendingVehicleNumber !== undefined;
  if (hasNumber) return patches;
  return patches.map((p) =>
    p.key === "offendingVehicleIdentified" && p.value === "partial"
      ? ({ ...p, value: "no" } as FactPatch)
      : p,
  );
}

/** India time as an ISO string with +05:30, the way people tell the time. */
export function istIso(date: Date): string {
  const shifted = new Date(date.getTime() + 330 * 60 * 1000);
  return `${shifted.toISOString().slice(0, 19)}+05:30`;
}

export async function extractFacts(llm: LLM, input: ExtractionInput): Promise<Extraction> {
  // No model key: plain word rules understand the common phrases.
  const result =
    llm.name === "fixture"
      ? { ok: true as const, value: matchStory(input.utterance, input.state, input.now) }
      : await llm.json(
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

  const { patches: raw, dropped } = toFactPatches(result.value, input.utterance);
  const patches = partialNeedsNumber(
    afterAccident(
      raw.map((p) => pastOnly(p, input.now)),
      input.state,
      input.now,
    ),
    input.state,
  );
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
