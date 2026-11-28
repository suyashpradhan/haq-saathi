import type { CaseState } from "@/domain/caseState";
import { isEstablished, type Fact, type FactKey, type FactValue } from "@/domain/facts";
import type { LocalText } from "@/domain/language";

/** How usable a fact is for deciding money. */
export type Reading<V> =
  | { state: "missing" }
  | { state: "firm"; value: V }
  | { state: "soft"; value: V; why: "low_confidence" | "conflicting" };

export function readFact<K extends FactKey>(state: CaseState, key: K): Reading<FactValue<K>> {
  const fact = state.facts[key] as Fact<K> | undefined;
  if (!fact) return { state: "missing" };
  const value = fact.value as FactValue<K>;
  if (fact.status === "conflicting") return { state: "soft", value, why: "conflicting" };
  if (isEstablished(fact)) return { state: "firm", value };
  return { state: "soft", value, why: "low_confidence" };
}

/** Any known value, firm or not. Clocks use this: a deadline should show even before confirmation. */
export function anyValue<V>(reading: Reading<V>): V | undefined {
  return reading.state === "missing" ? undefined : reading.value;
}

export type BlockerKind = "unknown" | "low_confidence" | "conflicting" | "future_outcome";
export type Blocker = { key: FactKey; kind: BlockerKind };

/**
 * The result of one condition: met, ruled out, or still open. An open check
 * says which facts hold it open and, optionally, what would close it.
 */
export type Check =
  { result: "yes" } | { result: "no" } | { result: "open"; blockers: Blocker[]; hint?: LocalText };

export const YES: Check = { result: "yes" };
export const NO: Check = { result: "no" };

export function open(blockers: Blocker[], hint?: LocalText): Check {
  return hint ? { result: "open", blockers, hint } : { result: "open", blockers };
}

/** Condition on one fact. The test may return "open" when the value itself leaves the outcome pending. */
export function checkFact<K extends FactKey>(
  state: CaseState,
  key: K,
  test: (value: FactValue<K>) => boolean | "open",
  hint?: LocalText,
): Check {
  const reading = readFact(state, key);
  if (reading.state === "missing") return open([{ key, kind: "unknown" }], hint);
  if (reading.state === "soft") return open([{ key, kind: reading.why }], hint);
  const outcome = test(reading.value);
  if (outcome === "open") return open([{ key, kind: "future_outcome" }], hint);
  return outcome ? YES : NO;
}
