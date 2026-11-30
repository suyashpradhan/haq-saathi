import { emptyCaseState, type CaseState } from "@/domain/caseState";
import { DomainEvent, type DomainEventInput } from "@/domain/events";
import type { Language } from "@/domain/language";
import { reduceCase } from "@/domain/reducer";
import { extractFacts } from "@/extraction/extract";
import { redactSensitive } from "@/extraction/redact";
import { evaluate } from "@/rules/evaluate";
import type { Evaluation } from "@/rules/types";

export type StoryCheck = {
  /** What was written, with Aadhaar, bank and card numbers masked. */
  story: string;
  language: Language;
  state: CaseState;
  evaluation: Evaluation;
};

const CASE_ID = "story";
const TURN_ID = "u1";

/**
 * The whole prototype in one pure function: the family's story in, what to do
 * now and what they may be owed out. The word matcher finds the facts (each
 * with its exact words), the events are reduced to a case, and the rules
 * engine alone decides money, eligibility and deadlines.
 */
export function checkStory(text: string, now: Date): StoryCheck {
  const { text: story } = redactSensitive(text.trim());
  const start = emptyCaseState(CASE_ID);
  const extraction = extractFacts({ utterance: story, state: start, now });
  const at = now.toISOString();

  const events: DomainEventInput[] = [
    { type: "CaseCreated", at, payload: { preferredLanguage: extraction.language } },
    {
      type: "TurnRecorded",
      at,
      payload: { turnId: TURN_ID, role: "user", text: story, language: extraction.language },
    },
  ];
  if (extraction.patches.length > 0 || extraction.userSaidUnknown.length > 0) {
    events.push({
      type: "FactsPatched",
      at,
      payload: {
        turnId: TURN_ID,
        source: "user",
        patches: extraction.patches,
        userSaidUnknown: extraction.userSaidUnknown,
      },
    });
  }

  const state = reduceCase(
    CASE_ID,
    events.map((e) => DomainEvent.parse(e)),
  );
  return { story, language: extraction.language, state, evaluation: evaluate(state, now) };
}
