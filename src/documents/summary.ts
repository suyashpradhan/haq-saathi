import { z } from "zod";
import type { CaseState } from "@/domain/caseState";
import { FACT_KEYS } from "@/domain/facts";
import type { Language } from "@/domain/language";
import type { LLM } from "@/providers/llm";
import { onlyGivenNumbers } from "@/reply/compose";
import { ACTION_LINES } from "@/reply/templates";
import { FACT_LABELS } from "@/rules/labels";
import { formatInr, formatInrShort } from "@/rules/money";
import type { Evaluation } from "@/rules/types";
import { onPaper, paperText, placeText, timeText } from "./facts";
import { SUMMARY_SYSTEM } from "./prompts";
import { STATUS_EN } from "./status";
import { spokenSummaryTemplate } from "./summaryTemplate";

export type CaseSummary = {
  /** In the family's language, to be read aloud. */
  spoken: string;
  /** English narrative for a legal aid volunteer; tables are added from the rules, not here. */
  printable: string;
  language: Language;
  source: "llm" | "template";
};

const FACT_STATUS_EN = { heard: "heard", confirmed: "confirmed", conflicting: "two answers heard" };
const MAX_SPOKEN_WORDS = 100;

/** Everything the SUMMARY prompt may use, and nothing more. */
export function summaryInput(state: CaseState, evaluation: Evaluation, language: Language) {
  return {
    language,
    facts: FACT_KEYS.flatMap((key) => {
      const fact = state.facts[key];
      if (!fact || key === "preferredLanguage") return [];
      return [
        {
          fact: FACT_LABELS[key].en,
          value: paperText(state, key) ?? "(two answers heard)",
          status: FACT_STATUS_EN[fact.status],
        },
      ];
    }),
    entitlements: evaluation.entitlements.map((e) => ({
      name: e.plainName.en,
      legalName: e.legalName,
      status: STATUS_EN[e.status],
      amount: e.amountText.en,
      upTo: e.amountMax === null ? null : formatInrShort(e.amountMax, "en"),
      deadline: e.deadlineText?.en ?? null,
      office: e.office.en,
      reason: e.reason.en,
    })),
    totalUpTo: `${formatInr(evaluation.totalMaxAmount)} (${formatInrShort(evaluation.totalMaxAmount, "en")})`,
    nextSteps: evaluation.actions.slice(0, 2).map((a) => ACTION_LINES[a.id].base[language]),
    openQuestions: evaluation.missingFacts.slice(0, 4).map((m) => FACT_LABELS[m.key].en),
    witnessNotes: state.witnesses.map((w) => w.translationEn || w.transcript),
    diary: state.diary.map((d) => d.text),
  };
}

/** The English narrative when no model is available: plain sentences from the facts. */
export function printableTemplate(state: CaseState): string {
  const name = paperText(state, "victimName");
  const age = onPaper(state, "victimAge");
  const when = timeText(onPaper(state, "accidentTime"));
  const where = placeText(state);
  const vehicle = paperText(state, "offendingVehicleDescription");
  const plate = paperText(state, "offendingVehicleNumber");
  const admitted = timeText(onPaper(state, "hospitalAdmissionTime"));
  const hospital = paperText(state, "hospitalName");
  const fir = paperText(state, "firNumber");
  const station = paperText(state, "policeStation");
  const relation = paperText(state, "reporterRelation");

  const lines = [
    name ? `Injured person: ${name}${age !== null ? `, age ${age}` : ""}.` : null,
    when || where ? `Accident: ${[when, where].filter(Boolean).join(", ")}.` : null,
    vehicle || plate
      ? `Other vehicle: ${[vehicle, plate ? `number ${plate}` : null].filter(Boolean).join(", ")}.`
      : null,
    admitted || hospital
      ? `Hospital: admitted ${[admitted, hospital ? `at ${hospital}` : null].filter(Boolean).join(" ")}.`
      : null,
    fir
      ? `Police: FIR No. ${fir}${station ? ` at ${station}` : ""}.`
      : onPaper(state, "firFiled") === false
        ? "Police: no FIR yet."
        : null,
    state.witnesses.length > 0 ? `Witness accounts recorded: ${state.witnesses.length}.` : null,
    relation ? `Told to Haq Saathi by the injured person's ${relation}.` : null,
  ];
  return lines.filter(Boolean).join(" ") || "Very little is known about this case yet.";
}

const SummaryOutput = z.object({
  spoken: z.string().trim().min(1).max(900),
  printable: z.string().trim().min(1).max(5000),
});

export async function summarize(
  llm: LLM,
  input: { state: CaseState; evaluation: Evaluation; language: Language; fixtureKey?: string },
): Promise<CaseSummary> {
  const { state, evaluation, language } = input;
  const fallback: CaseSummary = {
    spoken: spokenSummaryTemplate(state, evaluation, language),
    printable: printableTemplate(state),
    language,
    source: "template",
  };
  const given = summaryInput(state, evaluation, language);
  const result = await llm.json(
    {
      task: "summary",
      system: SUMMARY_SYSTEM,
      user: JSON.stringify(given),
      maxTokens: 2_000,
      ...(input.fixtureKey ? { fixtureKey: input.fixtureKey } : {}),
    },
    SummaryOutput,
  );
  if (!result.ok) return fallback;
  const { spoken, printable } = result.value;
  // A model that adds a number or rambles is not read out to a family.
  if (spoken.split(/\s+/).length > MAX_SPOKEN_WORDS) return fallback;
  if (!onlyGivenNumbers(`${spoken} ${printable}`, given)) return fallback;
  return { spoken, printable, language, source: "llm" };
}
