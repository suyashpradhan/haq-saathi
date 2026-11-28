import type { CaseState } from "@/domain/caseState";
import type { Fact, FactKey } from "@/domain/facts";
import type { Evaluation, MissingFact, Urgency } from "@/rules/types";
import { ANSWER_KIND, ASKABILITY, type AnswerKind } from "./askability";

export type ReasonCode =
  | "confirm_low_confidence"
  | "confirm_conflict"
  | "protect_deadline"
  | "unlock_money"
  | "case_detail";

export type NextQuestion = {
  factKey: FactKey;
  reasonCode: ReasonCode;
  isConfirmation: boolean;
  answerKind: AnswerKind;
  urgency: Urgency;
  unlocksAmount: number;
  /** For confirmations: what we heard, in the user's own words. */
  heard?: { value: unknown; quote: string; previous?: { value: unknown; quote: string } };
};

/** Stop asking after this many tries; the user may simply not know. */
export const MAX_ASKS_PER_FACT = 2;
/** Money value saturates: ₹2 lakh is worth half the maximum attention. */
const HALF_VALUE_AMOUNT = 200_000;
/** A fact that unlocks no money (names for papers) still has a little value. */
const PAPER_VALUE = 0.05;
const URGENCY_WEIGHT: Record<Urgency, number> = { high: 3, medium: 1.5, low: 1 };

export function scoreMissingFact(m: MissingFact): number {
  const money =
    m.unlocksAmount > 0 ? m.unlocksAmount / (m.unlocksAmount + HALF_VALUE_AMOUNT) : PAPER_VALUE;
  return money * URGENCY_WEIGHT[m.urgency] * ASKABILITY[m.key];
}

function askCounts(state: CaseState): Map<FactKey, number> {
  const counts = new Map<FactKey, number>();
  for (const turn of state.turns) {
    if (turn.role === "saathi" && turn.askedFactKey) {
      counts.set(turn.askedFactKey, (counts.get(turn.askedFactKey) ?? 0) + 1);
    }
  }
  return counts;
}

function best(candidates: MissingFact[]): MissingFact | undefined {
  // missingFacts arrive in a stable order, so ties keep the first one.
  let top: MissingFact | undefined;
  let topScore = -1;
  for (const m of candidates) {
    const score = scoreMissingFact(m);
    if (score > topScore) {
      top = m;
      topScore = score;
    }
  }
  return top;
}

/**
 * The one question to ask next (CLAUDE.md section 8). Confirmations of shaky
 * money facts come first; then the missing fact with the highest value of
 * information. Never asks what is already answered, or what the user said
 * they do not know. Returns null when there is nothing worth asking.
 */
export function nextQuestion(evaluation: Evaluation, state: CaseState): NextQuestion | null {
  const asked = askCounts(state);
  const candidates = evaluation.missingFacts.filter(
    (m) =>
      ASKABILITY[m.key] > 0 &&
      (asked.get(m.key) ?? 0) < MAX_ASKS_PER_FACT &&
      !(m.reason === "unknown" && state.saidUnknown[m.key]),
  );

  const confirmations = candidates.filter(
    (m) => m.reason !== "unknown" && m.entitlementIds.length > 0,
  );
  const chosen = best(confirmations) ?? best(candidates.filter((m) => m.reason === "unknown"));
  if (!chosen) return null;

  const isConfirmation = chosen.reason !== "unknown";
  const question: NextQuestion = {
    factKey: chosen.key,
    reasonCode: reasonFor(chosen),
    isConfirmation,
    answerKind: isConfirmation ? "yes_no" : ANSWER_KIND[chosen.key],
    urgency: chosen.urgency,
    unlocksAmount: chosen.unlocksAmount,
  };
  const fact = state.facts[chosen.key] as Fact | undefined;
  if (isConfirmation && fact) {
    question.heard = {
      value: fact.value,
      quote: fact.sourceQuote,
      ...(fact.previous
        ? { previous: { value: fact.previous.value, quote: fact.previous.sourceQuote } }
        : {}),
    };
  }
  return question;
}

function reasonFor(m: MissingFact): ReasonCode {
  if (m.reason === "conflicting") return "confirm_conflict";
  if (m.reason === "low_confidence") return "confirm_low_confidence";
  if (m.clockId || m.urgency === "high") return "protect_deadline";
  if (m.unlocksAmount > 0) return "unlock_money";
  return "case_detail";
}
