import type { FactKey } from "@/domain/facts";

/**
 * Can a relative standing in a hospital corridor know this right now? 0 to 1.
 * 0 means never ask (we learn it some other way).
 */
export const ASKABILITY: Record<FactKey, number> = {
  accidentTime: 1,
  hospitalAdmissionTime: 0.95,
  accidentPlace: 0.9,
  victimName: 1,
  victimAge: 0.9,
  victimRole: 0.95,
  victimVehicleType: 0.95,
  victimIsRegisteredOwner: 0.8,
  victimHasValidLicence: 0.7,
  offendingVehicleIdentified: 0.9,
  offendingVehicleDescription: 0.7,
  offendingVehicleNumber: 0.6,
  injurySeverity: 0.9,
  permanentDisabilityKnown: 0.2,
  hospitalName: 1,
  hospitalIsDesignated: 0.3,
  firFiled: 0.9,
  firNumber: 0.5,
  policeStation: 0.6,
  policeConfirmationDone: 0.5,
  victimHasBankAccount: 0.85,
  pmsbyDebitSeen: 0.5,
  victimVehicleInsured: 0.6,
  reporterRelation: 1,
  preferredLanguage: 0,
};

export type AnswerKind = "yes_no" | "choice" | "open";

/** How the answer is given: Haan/Nahi buttons, a few options, or free speech. */
export const ANSWER_KIND: Record<FactKey, AnswerKind> = {
  accidentTime: "open",
  hospitalAdmissionTime: "open",
  accidentPlace: "open",
  victimName: "open",
  victimAge: "open",
  victimRole: "choice",
  victimVehicleType: "choice",
  victimIsRegisteredOwner: "yes_no",
  victimHasValidLicence: "yes_no",
  offendingVehicleIdentified: "choice",
  offendingVehicleDescription: "open",
  offendingVehicleNumber: "open",
  injurySeverity: "choice",
  permanentDisabilityKnown: "choice",
  hospitalName: "open",
  hospitalIsDesignated: "yes_no",
  firFiled: "yes_no",
  firNumber: "open",
  policeStation: "open",
  policeConfirmationDone: "yes_no",
  victimHasBankAccount: "yes_no",
  pmsbyDebitSeen: "yes_no",
  victimVehicleInsured: "yes_no",
  reporterRelation: "open",
  preferredLanguage: "choice",
};
