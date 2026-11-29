import type { CaseState } from "@/domain/caseState";
import { PMSBY } from "@/rules/entitlements";
import type { EntitlementResult } from "@/rules/types";
import { onPaper, paperText, placeText, timeText } from "./facts";
import { statusLine } from "./status";
import type { ClaimDocument } from "./types";

/** What to carry to the bank, by outcome. Amounts and conditions come from the rules. */
export function pmsbyChecklist(state: CaseState, result: EntitlementResult): ClaimDocument {
  const severity = onPaper(state, "injurySeverity");
  const extra =
    severity === "death" ? PMSBY.claimDocuments.death : PMSBY.claimDocuments.disability;
  const accident = [placeText(state), timeText(onPaper(state, "accidentTime"))]
    .filter(Boolean)
    .join(", ");

  return {
    kind: "pmsby_checklist",
    title: "PMSBY claim checklist",
    subtitle: PMSBY.legalName,
    blocks: [
      { kind: "para", text: statusLine(result) },
      {
        kind: "fields",
        numbered: false,
        items: [
          { label: "Insured person", value: paperText(state, "victimName") },
          { label: "Accident", value: accident || null },
          { label: "Bank and branch", value: null },
          { label: "Account number", value: null, note: "Write by hand at the branch." },
          { label: "Nominee", value: null },
        ],
      },
      { kind: "heading", text: "What it pays" },
      { kind: "para", text: result.amountText.en },
      { kind: "heading", text: "Check first" },
      {
        kind: "checklist",
        items: [
          `Age between ${PMSBY.ageRange.min} and ${PMSBY.ageRange.max}.`,
          ...(result.whatWouldConfirm ? [result.whatWouldConfirm.en] : []),
        ],
      },
      { kind: "heading", text: "Take to the bank branch" },
      { kind: "checklist", items: [...PMSBY.claimDocuments.always, ...extra].map((d) => d.en) },
      { kind: "note", text: `Claim at: ${PMSBY.office.en}. Source: ${PMSBY.source.title}.` },
    ],
  };
}
