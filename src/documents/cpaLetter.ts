import type { CaseState } from "@/domain/caseState";
import { CPA_OWNER_DRIVER } from "@/rules/entitlements";
import type { EntitlementResult } from "@/rules/types";
import { onPaper, paperText, placeText, timeText } from "./facts";
import { statusLine } from "./status";
import type { ClaimDocument } from "./types";

const BLANK = "....................";

/** A letter to the victim's own motor insurer for the owner-driver accident cover. */
export function cpaClaimLetter(state: CaseState, result: EntitlementResult): ClaimDocument {
  const victim = paperText(state, "victimName") ?? BLANK;
  const vehicle = paperText(state, "victimVehicleType") ?? "vehicle";
  const when = timeText(onPaper(state, "accidentTime")) ?? BLANK;
  const where = placeText(state) ?? BLANK;
  const fir = paperText(state, "firNumber");
  const station = paperText(state, "policeStation");
  const relation = paperText(state, "reporterRelation");
  const harm = onPaper(state, "injurySeverity") === "death" ? "died" : "was injured";

  return {
    kind: "cpa_claim_letter",
    title: "Claim letter: owner-driver accident cover",
    subtitle: CPA_OWNER_DRIVER.legalName,
    blocks: [
      { kind: "note", text: statusLine(result) },
      {
        kind: "fields",
        numbered: false,
        items: [
          { label: "To", value: `The Claims Manager, ${BLANK} (insurance company)` },
          { label: "Policy number", value: null },
          { label: "Vehicle registration number", value: null },
          { label: "Date", value: null },
        ],
      },
      {
        kind: "para",
        text: `Subject: Claim under the Compulsory Personal Accident cover for the owner-driver, for ${victim}.`,
      },
      { kind: "para", text: "Dear Sir or Madam," },
      {
        kind: "para",
        text: `${victim} is the registered owner and driver of the ${vehicle} insured under the policy above. On ${when}, at ${where}, the ${vehicle} was hit in a road accident and ${victim} ${harm}.${fir ? ` FIR No. ${fir}${station ? ` was registered at ${station}` : ""}.` : ""}`,
      },
      {
        kind: "para",
        text: `The policy includes the Compulsory Personal Accident cover for the owner-driver: ${result.amountText.en}. Please register this claim and tell us which papers you need. The medical outcome will be shared as soon as the doctors certify it.`,
      },
      { kind: "heading", text: "Enclosed" },
      {
        kind: "checklist",
        items: [...CPA_OWNER_DRIVER.documents, ...CPA_OWNER_DRIVER.claimDocuments].map(
          (d) => d.en,
        ),
      },
      {
        kind: "signature",
        lines: [`Signature (${relation ? `${relation} of ${victim}` : "name and relation"})`, "Phone"],
      },
    ],
  };
}
