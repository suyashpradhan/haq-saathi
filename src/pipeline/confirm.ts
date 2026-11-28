import { caseNow } from "@/domain/caseState";
import type { DomainEventInput } from "@/domain/events";
import { FACT_VALUE_SCHEMAS, type FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import { reduceCase } from "@/domain/reducer";
import { applyAll, factChanges, nextId } from "./changes";
import { providersFor, type PipelineDeps } from "./deps";
import { commit, DEFAULT_LANGUAGE, planAndReply, type Outcome } from "./respond";

export type ConfirmInput = { caseId: string; factKey: FactKey; answer: "yes" | "no" };

export type ConfirmResult =
  ({ ok: true; turnId: string } & Outcome) | { ok: false; reason: "not_yes_no"; message: string };

const SAID: Record<Language, { yes: string; no: string }> = {
  hinglish: { yes: "Haan", no: "Nahi" },
  hi: { yes: "हाँ", no: "नहीं" },
  en: { yes: "Yes", no: "No" },
  kn: { yes: "ಹೌದು", no: "ಇಲ್ಲ" },
};

const isBooleanFact = (key: FactKey) => FACT_VALUE_SCHEMAS[key].safeParse(true).success;

/**
 * A Haan / Nahi tap. On a fact we already heard it confirms or rejects that
 * value; on an unanswered yes/no question it is the answer itself.
 */
export async function runConfirm(deps: PipelineDeps, input: ConfirmInput): Promise<ConfirmResult> {
  const before = reduceCase(input.caseId, deps.store.load(input.caseId));
  const now = caseNow(before, deps.realNow());
  const providers = providersFor(deps, before);
  const language = before.preferredLanguage ?? DEFAULT_LANGUAGE;
  const turnId = nextId("u", before.turns.filter((t) => t.role === "user").length);
  const said = SAID[language][input.answer];
  const at = now.toISOString();
  const fact = before.facts[input.factKey];

  const events: DomainEventInput[] = [
    {
      type: "TurnRecorded",
      at,
      payload: {
        turnId,
        role: "user",
        text: said,
        language,
        inputMode: "tap",
        isConfirmation: true,
      },
    },
  ];
  if (fact) {
    events.push({
      type: input.answer === "yes" ? "FactConfirmed" : "FactRejected",
      at,
      payload: { key: input.factKey, value: fact.value, turnId },
    });
  } else if (isBooleanFact(input.factKey)) {
    events.push({
      type: "FactsPatched",
      at,
      payload: {
        turnId,
        source: "user",
        patches: [
          {
            key: input.factKey,
            value: input.answer === "yes",
            confidence: 1,
            quote: said,
            explicit: true,
          },
        ],
        userSaidUnknown: [],
      },
    });
  } else {
    return { ok: false, reason: "not_yes_no", message: `${input.factKey} needs a spoken answer` };
  }

  const after = applyAll(before, events);
  const planned = await planAndReply({
    providers,
    before,
    after,
    now,
    changes: factChanges(before, after),
    distressLevel: "low",
    understood: true,
  });
  return {
    ok: true,
    turnId,
    ...(await commit(deps.store, providers, input.caseId, events, planned)),
  };
}
