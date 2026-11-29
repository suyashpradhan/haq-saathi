import { emptyCaseState, type CaseState, type Turn } from "./caseState";
import type { DomainEvent, EventOf, FactPatch } from "./events";
import {
  compareValues,
  parseFactValue,
  sameValue,
  type Fact,
  type FactCandidate,
  type FactKey,
  type FactMap,
  type FactSource,
  type FactValue,
} from "./facts";

/** Pure: the same events always give the same CaseState. */
export function reduceCase(caseId: string, events: readonly DomainEvent[]): CaseState {
  return events.reduce(applyEvent, emptyCaseState(caseId));
}

export function applyEvent(state: CaseState, event: DomainEvent): CaseState {
  const next = applyByType(state, event);
  return { ...next, eventCount: state.eventCount + 1, updatedAt: event.at };
}

function applyByType(state: CaseState, event: DomainEvent): CaseState {
  switch (event.type) {
    case "CaseCreated":
      return {
        ...state,
        createdAt: state.createdAt ?? event.at,
        isDemo: event.payload.isDemo,
        clockOffsetMs: event.payload.clockOffsetMs,
        preferredLanguage: state.preferredLanguage ?? event.payload.preferredLanguage ?? null,
      };
    case "TurnRecorded":
      return applyTurn(state, event);
    case "FactsPatched":
      return applyPatches(state, event);
    case "FactConfirmed":
      return { ...state, facts: confirmFact(state.facts, event.payload.key, event.payload.value) };
    case "FactRejected":
      return { ...state, facts: rejectFact(state.facts, event.payload.key, event.payload.value) };
    case "WitnessRecorded":
      return { ...state, witnesses: [...state.witnesses, { ...event.payload }] };
    case "DiaryNoted":
      return { ...state, diary: [...state.diary, { ...event.payload, at: event.at }] };
    case "DocumentGenerated":
      return { ...state, documents: [...state.documents, { ...event.payload, at: event.at }] };
  }
}

function applyTurn(state: CaseState, event: EventOf<"TurnRecorded">): CaseState {
  const p = event.payload;
  const turn: Turn = {
    turnId: p.turnId,
    role: p.role,
    text: p.text,
    language: p.language,
    at: event.at,
    ...(p.askedFactKey ? { askedFactKey: p.askedFactKey } : {}),
    ...(p.isConfirmation !== undefined ? { isConfirmation: p.isConfirmation } : {}),
    ...(p.inputMode ? { inputMode: p.inputMode } : {}),
  };
  const pendingQuestion =
    p.role === "saathi"
      ? p.askedFactKey
        ? { factKey: p.askedFactKey, isConfirmation: p.isConfirmation ?? false, turnId: p.turnId }
        : null
      : state.pendingQuestion;
  const statedLanguage = state.facts.preferredLanguage?.value;
  return {
    ...state,
    turns: [...state.turns, turn],
    pendingQuestion,
    preferredLanguage: statedLanguage ?? (p.role === "user" ? p.language : state.preferredLanguage),
  };
}

function applyPatches(state: CaseState, event: EventOf<"FactsPatched">): CaseState {
  const { turnId, source, patches, userSaidUnknown } = event.payload;
  let facts = state.facts;
  for (const patch of patches) {
    facts = mergePatch(facts, patch, source, turnId, event.at);
  }
  const saidUnknown = { ...state.saidUnknown };
  for (const key of userSaidUnknown) {
    if (!facts[key]) saidUnknown[key] = event.at;
  }
  const statedLanguage = facts.preferredLanguage?.value;
  return {
    ...state,
    facts,
    saidUnknown,
    preferredLanguage: statedLanguage ?? state.preferredLanguage,
  };
}

function getFact<K extends FactKey>(facts: FactMap, key: K): Fact<K> | undefined {
  return facts[key] as Fact<K> | undefined;
}

function withFact(facts: FactMap, fact: Fact): FactMap {
  return { ...facts, [fact.key]: fact };
}

function withoutFact(facts: FactMap, key: FactKey): FactMap {
  const copy = { ...facts };
  delete copy[key];
  return copy;
}

function makeFact<K extends FactKey>(
  key: K,
  candidate: FactCandidate<K>,
  status: Fact["status"],
  previous?: Fact<K>["previous"],
): Fact {
  const fact = { key, ...candidate, status, ...(previous ? { previous } : {}) };
  return fact as unknown as Fact;
}

function candidateOf<K extends FactKey>(fact: Fact<K>): FactCandidate<K> {
  return {
    value: fact.value as FactValue<K>,
    confidence: fact.confidence,
    source: fact.source,
    sourceTurnId: fact.sourceTurnId,
    sourceQuote: fact.sourceQuote,
    updatedAt: fact.updatedAt,
  };
}

/**
 * Merge one heard value into the facts. New detail updates a fact; a real
 * contradiction never silently overwrites: the fact becomes "conflicting" and
 * keeps the earlier value so the user can choose.
 */
function mergePatch(
  facts: FactMap,
  patch: FactPatch,
  source: FactSource,
  turnId: string,
  at: string,
): FactMap {
  const key = patch.key;
  const value = parseFactValue(key, patch.value);
  if (value === null) return facts;

  const incoming: FactCandidate = {
    value,
    confidence: patch.explicit ? 1 : patch.confidence,
    source,
    sourceTurnId: turnId,
    sourceQuote: patch.quote,
    updatedAt: at,
  };
  const existing = getFact(facts, key);

  if (!existing || patch.explicit) {
    return withFact(facts, makeFact(key, incoming, patch.explicit ? "confirmed" : "heard"));
  }

  if (existing.status === "conflicting") {
    const repeatsOne =
      sameValue(key, existing.value, value) ||
      (existing.previous !== undefined && sameValue(key, existing.previous.value, value));
    if (repeatsOne) return facts;
    return withFact(facts, makeFact(key, incoming, "conflicting", existing.previous));
  }

  const comparison = compareValues(key, existing.value, value);
  if (comparison.kind === "same" && !patch.contradicts) {
    if (incoming.confidence <= existing.confidence) return facts;
    // Same value said more clearly: keep the clearer words as its provenance.
    return withFact(facts, makeFact(key, { ...incoming, value: existing.value }, existing.status));
  }
  if (comparison.kind === "update" && !patch.contradicts) {
    return withFact(facts, makeFact(key, { ...incoming, value: comparison.value }, "heard"));
  }
  if (comparison.kind === "same") return facts;

  const previous = { ...candidateOf(existing), status: existing.status };
  return withFact(facts, makeFact(key, incoming, "conflicting", previous));
}

function confirmFact(facts: FactMap, key: FactKey, rawValue: unknown): FactMap {
  const existing = getFact(facts, key);
  const value = parseFactValue(key, rawValue);
  if (!existing || value === null) return facts;

  if (sameValue(key, existing.value, value)) {
    return withFact(facts, makeFact(key, { ...candidateOf(existing), confidence: 1 }, "confirmed"));
  }
  if (existing.previous && sameValue(key, existing.previous.value, value)) {
    const { status: _status, ...previous } = existing.previous;
    return withFact(facts, makeFact(key, { ...previous, confidence: 1 }, "confirmed"));
  }
  return facts;
}

/** "Nahi" to a heard value: drop it, falling back to the earlier value if there was one. */
function rejectFact(facts: FactMap, key: FactKey, rawValue: unknown): FactMap {
  const existing = getFact(facts, key);
  const value = parseFactValue(key, rawValue);
  if (!existing || value === null) return facts;

  if (sameValue(key, existing.value, value)) {
    if (!existing.previous) return withoutFact(facts, key);
    const { status, ...previous } = existing.previous;
    return withFact(facts, makeFact(key, previous, status));
  }
  if (existing.previous && sameValue(key, existing.previous.value, value)) {
    return withFact(facts, makeFact(key, candidateOf(existing), "heard"));
  }
  return facts;
}
