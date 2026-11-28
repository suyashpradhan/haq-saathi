import type { CaseState } from "@/domain/caseState";
import type { DomainEvent } from "@/domain/events";
import { DomainEvent as DomainEventSchema, type DomainEventInput } from "@/domain/events";
import { FACT_KEYS } from "@/domain/facts";
import { applyEvent } from "@/domain/reducer";
import type { FactChange } from "@/reply/compose";

/** Applies not-yet-stored events to a state, validating them exactly as the store will. */
export function applyAll(state: CaseState, inputs: readonly DomainEventInput[]): CaseState {
  return inputs
    .map((input): DomainEvent => DomainEventSchema.parse(input))
    .reduce(applyEvent, state);
}

/** Facts that are new or different after this turn, in a stable order. */
export function factChanges(before: CaseState, after: CaseState): FactChange[] {
  const changes: FactChange[] = [];
  for (const key of FACT_KEYS) {
    const next = after.facts[key];
    if (!next) continue;
    const prev = before.facts[key];
    const same =
      prev &&
      JSON.stringify(prev.value) === JSON.stringify(next.value) &&
      prev.status === next.status &&
      prev.confidence === next.confidence &&
      prev.sourceQuote === next.sourceQuote;
    if (same) continue;
    changes.push({
      key,
      value: next.value,
      status: next.status,
      confidence: next.confidence,
      quote: next.sourceQuote,
      source: next.source,
    });
  }
  return changes;
}

/** Turn ids are per case and predictable: u1, s1, u2, s2, w1, d1 ... */
export function nextId(prefix: "u" | "s" | "w" | "d", count: number): string {
  return `${prefix}${count + 1}`;
}
