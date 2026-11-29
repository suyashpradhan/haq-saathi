import type { CaseState } from "@/domain/caseState";
import { FACT_KEYS } from "@/domain/facts";
import { NALSA_NUMBER } from "@/rules/entitlements";
import { FACT_LABELS } from "@/rules/labels";
import { formatInr } from "@/rules/money";
import type { EntitlementStatus, Evaluation } from "@/rules/types";
import { paperText, timeText } from "./facts";
import { STATUS_EN } from "./status";
import type { CaseSummary } from "./summary";
import type { ClaimDocument } from "./types";

const ORDER: EntitlementStatus[] = ["pakka", "ho_sakta_hai", "lagu_nahi"];
const FACT_STATUS = { heard: "Heard", confirmed: "Confirmed", conflicting: "Two answers heard" };
const SOURCE = { user: "Family", witness: "Witness", diary: "Diary" };

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * For a DLSA paralegal: the narrative may come from the model; every table
 * (facts, money, deadlines) is printed straight from the case and the rules.
 */
export function legalAidSummary(
  state: CaseState,
  evaluation: Evaluation,
  summary: CaseSummary,
): ClaimDocument {
  const facts = FACT_KEYS.flatMap((key) => {
    const fact = state.facts[key];
    if (!fact || key === "preferredLanguage") return [];
    return [
      [
        capitalise(FACT_LABELS[key].en.replace(/^the /, "")),
        paperText(state, key) ?? "-",
        FACT_STATUS[fact.status],
        `${SOURCE[fact.source]}: "${fact.sourceQuote}"`,
      ],
    ];
  });

  const entitlements = [...evaluation.entitlements]
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
    .map((e) => [
      `${e.plainName.en} (${e.legalName})`,
      STATUS_EN[e.status],
      e.amountText.en,
      e.deadlineText?.en ?? "-",
      e.office.en,
    ]);

  const clocks = evaluation.clocks
    .filter((c) => c.severity !== "expired")
    .map((c) => [c.label.en, timeText(c.deadline) ?? "-"]);

  return {
    kind: "legal_aid_summary",
    title: "Case summary for legal aid",
    subtitle: `Haq Saathi case ${state.caseId.slice(0, 8)}, prepared ${timeText(evaluation.evaluatedAt) ?? ""}`,
    blocks: [
      {
        kind: "note",
        text: "Prepared from what the family said. \"Heard\" means said once and not yet confirmed. Check each point with the family before filing.",
      },
      { kind: "heading", text: "What happened" },
      { kind: "para", text: summary.printable },
      { kind: "heading", text: "Facts" },
      { kind: "table", head: ["Fact", "Value", "Status", "Said as"], rows: facts },
      { kind: "heading", text: "Possible compensation" },
      {
        kind: "table",
        head: ["Claim", "Status", "Amount", "Deadline", "Office"],
        rows: entitlements,
      },
      {
        kind: "para",
        text: `Total, up to ${formatInr(evaluation.totalMaxAmount)}. This is not a promise; claims for the same harm are counted once.`,
      },
      ...(clocks.length > 0
        ? [
            { kind: "heading" as const, text: "Deadlines running" },
            { kind: "table" as const, head: ["What", "By"], rows: clocks },
          ]
        : []),
      ...(evaluation.missingFacts.length > 0
        ? [
            { kind: "heading" as const, text: "Still to find out" },
            {
              kind: "checklist" as const,
              items: evaluation.missingFacts
                .slice(0, 6)
                .map((m) => capitalise(FACT_LABELS[m.key].en)),
            },
          ]
        : []),
      ...state.witnesses.flatMap((w) => [
        {
          kind: "heading" as const,
          text: `Witness, recorded ${timeText(w.recordedAt) ?? ""} (${w.durationSec} s)`,
        },
        { kind: "para" as const, text: w.translationEn || w.transcript },
        {
          kind: "note" as const,
          text: `SHA-256 of the recording: ${w.sha256}${w.audioIsSample ? " (demo sample)" : ""}`,
        },
      ]),
      ...(state.diary.length > 0
        ? [
            { kind: "heading" as const, text: "Family diary" },
            {
              kind: "table" as const,
              head: ["When", "Note"],
              rows: state.diary.map((d) => [timeText(d.at) ?? "-", d.text]),
            },
          ]
        : []),
      {
        kind: "note",
        text: `Information, not legal advice. Free legal aid (NALSA): ${NALSA_NUMBER}.`,
      },
    ],
  };
}
