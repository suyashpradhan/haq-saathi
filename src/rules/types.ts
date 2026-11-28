import { z } from "zod";
import { FactKey } from "@/domain/facts";
import { LocalText } from "@/domain/language";

export const ENTITLEMENT_IDS = [
  "pm_rahat",
  "hit_and_run",
  "no_fault_164",
  "mact_166",
  "cpa_owner_driver",
  "pmsby",
  "interim_164a",
] as const;
export const EntitlementId = z.enum(ENTITLEMENT_IDS);
export type EntitlementId = z.infer<typeof EntitlementId>;

export const EntitlementStatus = z.enum(["pakka", "ho_sakta_hai", "lagu_nahi"]);
export type EntitlementStatus = z.infer<typeof EntitlementStatus>;

export const Urgency = z.enum(["high", "medium", "low"]);
export type Urgency = z.infer<typeof Urgency>;

export const SourceRef = z.object({ title: z.string().min(1), url: z.url().nullable() });
export type SourceRef = z.infer<typeof SourceRef>;

export const EntitlementResult = z.object({
  id: EntitlementId,
  status: EntitlementStatus,
  plainName: LocalText,
  legalName: z.string().min(1),
  amountText: LocalText,
  /** Highest rupee amount this could be, given what we know. null: the tribunal decides. */
  amountMax: z.number().int().nonnegative().nullable(),
  reason: LocalText,
  /** What would move it to Pakka. null when already Pakka or ruled out. */
  whatWouldConfirm: LocalText.nullable(),
  office: LocalText,
  documents: z.array(LocalText),
  deadlineText: LocalText.nullable(),
  source: SourceRef,
  lastVerified: z.iso.date(),
  verifyWithLegalAid: z.boolean(),
  /** Facts this result rests on, so the UI can show the exact quote behind each. */
  factsUsed: z.array(FactKey),
});
export type EntitlementResult = z.infer<typeof EntitlementResult>;

export const CLOCK_IDS = [
  "pm_rahat_reach_hospital",
  "pm_rahat_police_confirmation",
  "pm_rahat_cover_window",
  "hit_and_run_far_to_ceo",
] as const;
export const ClockId = z.enum(CLOCK_IDS);
export type ClockId = z.infer<typeof ClockId>;

export const ClockSeverity = z.enum(["expired", "critical", "warning", "info"]);
export type ClockSeverity = z.infer<typeof ClockSeverity>;

export const Clock = z.object({
  id: ClockId,
  entitlementId: EntitlementId,
  label: LocalText,
  deadline: z.iso.datetime({ offset: true }),
  msRemaining: z.number().int(),
  severity: ClockSeverity,
  /** Facts that would stop this clock or change it. */
  factKeys: z.array(FactKey),
});
export type Clock = z.infer<typeof Clock>;

export const MissingFact = z.object({
  key: FactKey,
  /** Sum of the most money this fact could unlock or rule out. */
  unlocksAmount: z.number().int().nonnegative(),
  urgency: Urgency,
  entitlementIds: z.array(EntitlementId),
  reason: z.enum(["unknown", "low_confidence", "conflicting"]),
  clockId: ClockId.nullable(),
});
export type MissingFact = z.infer<typeof MissingFact>;

export const SCRIPT_IDS = [
  "hospital_pm_rahat",
  "police_fir_hit_and_run",
  "police_pm_rahat_confirm",
  "police_far_request",
] as const;
export const ScriptId = z.enum(SCRIPT_IDS);
export type ScriptId = z.infer<typeof ScriptId>;

export const ACTION_IDS = [
  "reach_hospital",
  "file_fir",
  "register_pm_rahat",
  "police_confirm_pm_rahat",
  "record_witness",
  "request_far",
] as const;
export const ActionId = z.enum(ACTION_IDS);
export type ActionId = z.infer<typeof ActionId>;

export const UrgentAction = z.object({
  id: ActionId,
  priority: z.number().int(),
  text: LocalText,
  clockId: ClockId.nullable(),
  scriptId: ScriptId.nullable(),
});
export type UrgentAction = z.infer<typeof UrgentAction>;

export const Evaluation = z.object({
  evaluatedAt: z.iso.datetime({ offset: true }),
  entitlements: z.array(EntitlementResult),
  clocks: z.array(Clock),
  missingFacts: z.array(MissingFact),
  /** Most urgent first. The first one is the "Abhi sabse zaroori" card. */
  actions: z.array(UrgentAction),
  /** "Up to" total: never a promise. Mutually exclusive claims count once. */
  totalMaxAmount: z.number().int().nonnegative(),
});
export type Evaluation = z.infer<typeof Evaluation>;
