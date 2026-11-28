import type { CaseState } from "@/domain/caseState";
import { evaluate } from "@/rules/evaluate";
import type { EntitlementId, EntitlementResult, Evaluation } from "@/rules/types";

export function result(evaluation: Evaluation, id: EntitlementId): EntitlementResult {
  const found = evaluation.entitlements.find((e) => e.id === id);
  if (!found) throw new Error(`no result for ${id}`);
  return found;
}

export function statusOf(
  state: CaseState,
  id: EntitlementId,
  now: Date,
): EntitlementResult["status"] {
  return result(evaluate(state, now), id).status;
}
