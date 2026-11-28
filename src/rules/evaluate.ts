import type { CaseState } from "@/domain/caseState";
import { computeActions } from "./actions";
import { ASSESSORS, type Assessment } from "./assess";
import { computeClocks } from "./clocks";
import { ENTITLEMENTS } from "./entitlements";
import { computeMissingFacts } from "./missing";
import {
  ENTITLEMENT_IDS,
  type EntitlementId,
  type EntitlementResult,
  type Evaluation,
} from "./types";

/**
 * The rules engine. Pure and deterministic: the same CaseState and the same
 * "now" always give the same answer. No I/O, no LLM, no Date.now().
 */
export function evaluate(state: CaseState, now: Date): Evaluation {
  const assessments = Object.fromEntries(
    ENTITLEMENT_IDS.map((id) => [id, ASSESSORS[id](state)]),
  ) as Record<EntitlementId, Assessment>;
  const clocks = computeClocks(state, assessments, now);
  const actions = computeActions(state, assessments, clocks);
  const missingFacts = computeMissingFacts(state, assessments, clocks, actions);

  return {
    evaluatedAt: now.toISOString(),
    entitlements: ENTITLEMENT_IDS.map((id) => toResult(assessments[id])),
    clocks,
    missingFacts,
    actions,
    totalMaxAmount: totalMax(assessments),
  };
}

function toResult(a: Assessment): EntitlementResult {
  const meta = ENTITLEMENTS[a.id];
  return {
    id: a.id,
    status: a.status,
    plainName: meta.plainName,
    legalName: meta.legalName,
    amountText: a.amountText,
    amountMax: a.amountMax,
    reason: a.reason,
    whatWouldConfirm: a.whatWouldConfirm,
    office: meta.office,
    documents: meta.documents,
    deadlineText: meta.deadlineText,
    source: meta.source,
    lastVerified: meta.lastVerified,
    verifyWithLegalAid: meta.verifyWithLegalAid,
    factsUsed: a.factsUsed,
  };
}

/** "Up to" total over everything not ruled out. Claims for the same harm count once (the largest). */
function totalMax(assessments: Record<EntitlementId, Assessment>): number {
  const groups = new Map<string, number>();
  let sum = 0;
  for (const id of ENTITLEMENT_IDS) {
    const a = assessments[id];
    if (a.status === "lagu_nahi" || a.amountMax === null) continue;
    const group = ENTITLEMENTS[id].exclusiveGroup;
    if (group) groups.set(group, Math.max(groups.get(group) ?? 0, a.amountMax));
    else sum += a.amountMax;
  }
  for (const value of groups.values()) sum += value;
  return sum;
}
