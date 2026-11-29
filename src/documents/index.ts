import type { CaseState } from "@/domain/caseState";
import type { EntitlementId, EntitlementResult, Evaluation } from "@/rules/types";
import { cpaClaimLetter } from "./cpaLetter";
import { formI, formIvNote } from "./hitAndRun";
import { legalAidSummary } from "./legalAid";
import { pmsbyChecklist } from "./pmsby";
import type { CaseSummary } from "./summary";
import type { ClaimDocument } from "./types";

/**
 * The claim pack: every paper whose claim is not ruled out, plus the legal
 * aid summary. Pure: same case and rules output, same papers.
 */
export function buildClaimPack(
  state: CaseState,
  evaluation: Evaluation,
  summary: CaseSummary,
): ClaimDocument[] {
  const open = (id: EntitlementId): EntitlementResult | null => {
    const result = evaluation.entitlements.find((e) => e.id === id);
    return result && result.status !== "lagu_nahi" ? result : null;
  };
  const docs: ClaimDocument[] = [];
  if (open("hit_and_run")) docs.push(formI(state), formIvNote(state));
  const pmsby = open("pmsby");
  if (pmsby) docs.push(pmsbyChecklist(state, pmsby));
  const cpa = open("cpa_owner_driver");
  if (cpa) docs.push(cpaClaimLetter(state, cpa));
  docs.push(legalAidSummary(state, evaluation, summary));
  return docs;
}

export { shareText, whatsAppLink } from "./share";
export { summarize, summaryInput, type CaseSummary } from "./summary";
export { spokenSummaryTemplate } from "./summaryTemplate";
export { ClaimDocument, DocBlock, DocumentKind, FormField } from "./types";
