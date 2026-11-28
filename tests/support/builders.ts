import type { CaseState } from "@/domain/caseState";
import type { DomainEvent, FactPatch } from "@/domain/events";
import type { FactKey, FactSource } from "@/domain/facts";
import { reduceCase } from "@/domain/reducer";

/** India time, as people say it: ist("2026-11-28", "21:40"). */
export function ist(date: string, time: string): string {
  return `${date}T${time}:00+05:30`;
}

export const T0 = ist("2026-11-28", "22:00");

export type PatchSpec = {
  key: FactKey;
  value: unknown;
  confidence?: number;
  quote?: string;
  contradicts?: FactKey;
  explicit?: boolean;
};

export function patch(
  key: FactKey,
  value: unknown,
  confidence = 0.9,
  extra: Partial<PatchSpec> = {},
): PatchSpec {
  return { key, value, confidence, ...extra };
}

let turnCounter = 0;

export function created(at = T0): DomainEvent {
  return { type: "CaseCreated", at, payload: { isDemo: false, clockOffsetMs: 0 } };
}

export function patched(
  specs: PatchSpec[],
  opts: { at?: string; turnId?: string; source?: FactSource; userSaidUnknown?: FactKey[] } = {},
): DomainEvent {
  const turnId = opts.turnId ?? `t${++turnCounter}`;
  const patches: FactPatch[] = specs.map((s) => ({
    key: s.key,
    value: s.value,
    confidence: s.confidence ?? 0.9,
    quote: s.quote ?? `said: ${String(JSON.stringify(s.value))}`,
    ...(s.contradicts ? { contradicts: s.contradicts } : {}),
    ...(s.explicit ? { explicit: true } : {}),
  }));
  return {
    type: "FactsPatched",
    at: opts.at ?? T0,
    payload: {
      turnId,
      source: opts.source ?? "user",
      patches,
      userSaidUnknown: opts.userSaidUnknown ?? [],
    },
  };
}

export function asked(
  factKey: FactKey,
  opts: { at?: string; isConfirmation?: boolean } = {},
): DomainEvent {
  return {
    type: "TurnRecorded",
    at: opts.at ?? T0,
    payload: {
      turnId: `s${++turnCounter}`,
      role: "saathi",
      text: `question about ${factKey}`,
      language: "hinglish",
      askedFactKey: factKey,
      isConfirmation: opts.isConfirmation ?? false,
    },
  };
}

/** A case from heard facts, all said in one turn. */
export function caseWith(specs: PatchSpec[], more: DomainEvent[] = []): CaseState {
  return reduceCase("case-1", [created(), patched(specs), ...more]);
}
