import { lt, type LocalText } from "@/domain/language";
import { formatInr } from "./money";
import type { EntitlementId, SourceRef, Urgency } from "./types";

/**
 * The seven entitlements, as data. Every rupee amount and every legal deadline
 * in the app lives in this file and nowhere else (CLAUDE.md section 4).
 *
 * lastVerified: the date these figures were taken from CLAUDE.md section 4.
 * Re-check each source before a release; laws here are still moving.
 */
const LAST_VERIFIED = "2026-11-29";

export type EntitlementMeta = {
  id: EntitlementId;
  plainName: LocalText;
  legalName: string;
  office: LocalText;
  documents: LocalText[];
  deadlineText: LocalText | null;
  source: SourceRef;
  lastVerified: string;
  /** Claims in the same group pay for the same harm: the "up to" total counts only the largest. */
  exclusiveGroup: "motor_claim" | null;
  /** How time-critical the scheme is before any clock is known. */
  baseUrgency: Urgency;
  verifyWithLegalAid: boolean;
};

const PM_RAHAT_HOURS = { admission: 24, policeStandard: 24, policeLifeThreatening: 48 } as const;
const HIT_AND_RUN_DAYS = { farMonths: 1, enquiry: 30, sanction: 15 } as const;

export const PM_RAHAT = {
  id: "pm_rahat",
  plainName: lt("मुफ़्त इलाज", "Free treatment"),
  legalName: "PM-RAHAT scheme",
  office: lt("अस्पताल (NHA सिस्टम से) और पुलिस", "Hospital (through the NHA system) and police"),
  documents: [],
  deadlineText: lt(
    `एक्सीडेंट के ${PM_RAHAT_HOURS.admission} घंटे के अंदर अस्पताल में भर्ती। पुलिस ${PM_RAHAT_HOURS.policeStandard} घंटे में पुष्टि करे (जान का खतरा हो तो ${PM_RAHAT_HOURS.policeLifeThreatening} घंटे)।`,
    `Admitted within ${PM_RAHAT_HOURS.admission} hours of the accident. Police confirm within ${PM_RAHAT_HOURS.policeStandard} hours (${PM_RAHAT_HOURS.policeLifeThreatening} hours if life-threatening).`,
  ),
  source: {
    title:
      "MoRTH Cashless Treatment of Road Accident Victims Scheme 2025 (S.O. 2015(E), 5 May 2025), renamed PM-RAHAT, launched 13 Feb 2026",
    url: "https://morth.nic.in",
  },
  lastVerified: LAST_VERIFIED,
  exclusiveGroup: null,
  baseUrgency: "high",
  verifyWithLegalAid: false,
  maxCover: 150_000,
  coverDays: 7,
  admissionWindowHours: PM_RAHAT_HOURS.admission,
  policeConfirmHours: {
    standard: PM_RAHAT_HOURS.policeStandard,
    lifeThreatening: PM_RAHAT_HOURS.policeLifeThreatening,
  },
} as const satisfies EntitlementMeta & Record<string, unknown>;

export const HIT_AND_RUN = {
  id: "hit_and_run",
  plainName: lt("हिट-एंड-रन मुआवज़ा", "Hit-and-run compensation"),
  legalName: "Compensation to Victims of Hit and Run Motor Accidents Scheme 2022",
  office: lt(
    "एक्सीडेंट वाली जगह के SDM / तहसीलदार (क्लेम जाँच अधिकारी)",
    "Claims Enquiry Officer (SDM / Tehsildar / RDO) where the accident happened",
  ),
  documents: [
    lt("फ़ॉर्म I और फ़ॉर्म IV", "Form I and Form IV"),
    lt("FIR की कॉपी", "Copy of the FIR"),
    lt(
      "चोट की रिपोर्ट (मृत्यु हो तो पोस्ट-मॉर्टम और मृत्यु प्रमाण पत्र)",
      "Injury report (or post-mortem report and death certificate)",
    ),
    lt("बैंक पासबुक", "Bank passbook"),
    lt("पते का सबूत", "Address proof"),
  ],
  deadlineText: lt(
    `पुलिस ${HIT_AND_RUN_DAYS.farMonths} महीने में First Accident Report क्लेम जाँच अधिकारी को भेजे। जाँच ${HIT_AND_RUN_DAYS.enquiry} दिन में, मंज़ूरी ${HIT_AND_RUN_DAYS.sanction} दिन में।`,
    `Police send the First Accident Report to the Claims Enquiry Officer within ${HIT_AND_RUN_DAYS.farMonths} month. Enquiry within ${HIT_AND_RUN_DAYS.enquiry} days, sanction within ${HIT_AND_RUN_DAYS.sanction} days.`,
  ),
  source: {
    title: "Compensation to Victims of Hit and Run Motor Accidents Scheme 2022 (MV Act s.161)",
    url: "https://morth.nic.in",
  },
  lastVerified: LAST_VERIFIED,
  exclusiveGroup: "motor_claim",
  baseUrgency: "medium",
  verifyWithLegalAid: false,
  amounts: { death: 200_000, grievous: 50_000 },
  farToClaimsOfficerMonths: HIT_AND_RUN_DAYS.farMonths,
  enquiryDays: HIT_AND_RUN_DAYS.enquiry,
  sanctionDays: HIT_AND_RUN_DAYS.sanction,
} as const satisfies EntitlementMeta & Record<string, unknown>;

export const NO_FAULT_164 = {
  id: "no_fault_164",
  plainName: lt("बिना गलती साबित किए मुआवज़ा", "Compensation without proving fault"),
  legalName: "Motor Vehicles Act, section 164",
  office: lt("मोटर दुर्घटना दावा ट्रिब्यूनल (MACT)", "Motor Accident Claims Tribunal (MACT)"),
  documents: [lt("FIR की कॉपी", "Copy of the FIR")],
  deadlineText: null,
  source: {
    title: "Motor Vehicles Act 1988, s.164 (in force 1 Apr 2022)",
    url: "https://www.indiacode.nic.in",
  },
  lastVerified: LAST_VERIFIED,
  exclusiveGroup: "motor_claim",
  baseUrgency: "low",
  verifyWithLegalAid: true,
  amounts: { death: 500_000, grievous: 250_000 },
} as const satisfies EntitlementMeta & Record<string, unknown>;

export const MACT_166 = {
  id: "mact_166",
  plainName: lt("पूरा मुआवज़ा (ट्रिब्यूनल)", "Full compensation (tribunal)"),
  legalName: "Motor Vehicles Act, section 166",
  office: lt("मोटर दुर्घटना दावा ट्रिब्यूनल (MACT)", "Motor Accident Claims Tribunal (MACT)"),
  documents: [
    lt("FIR की कॉपी", "Copy of the FIR"),
    lt("पुलिस की Detailed Accident Report (DAR)", "Police Detailed Accident Report (DAR)"),
  ],
  deadlineText: lt(
    "6 महीने की सीमा पर अभी सुप्रीम कोर्ट की रोक है, फिर भी जल्दी दावा करें। पुलिस की DAR को ही दावा माना जाता है।",
    "The 6-month limit is stayed by the Supreme Court for now; still file early. The police DAR is treated as the claim.",
  ),
  source: {
    title:
      "Motor Vehicles Act 1988, s.166 (6-month limit in s.166(3) stayed by the Supreme Court, Nov 2025)",
    url: "https://www.indiacode.nic.in",
  },
  lastVerified: LAST_VERIFIED,
  exclusiveGroup: "motor_claim",
  baseUrgency: "low",
  verifyWithLegalAid: true,
} as const satisfies EntitlementMeta & Record<string, unknown>;

export const CPA_OWNER_DRIVER = {
  id: "cpa_owner_driver",
  plainName: lt("गाड़ी बीमा का एक्सीडेंट कवर", "Vehicle insurance accident cover"),
  legalName: "Compulsory Personal Accident cover for owner-driver (IRDAI)",
  office: lt("उनकी अपनी गाड़ी की बीमा कंपनी", "Their own vehicle's insurance company"),
  documents: [
    lt("गाड़ी की बीमा पॉलिसी का नंबर", "Vehicle insurance policy number"),
    lt("ड्राइविंग लाइसेंस", "Driving licence"),
    lt("गाड़ी की RC", "Vehicle RC"),
  ],
  deadlineText: null,
  source: {
    title: "IRDAI, Compulsory Personal Accident cover for owner-driver (since 2018)",
    url: "https://irdai.gov.in",
  },
  lastVerified: LAST_VERIFIED,
  exclusiveGroup: null,
  baseUrgency: "low",
  verifyWithLegalAid: false,
  maxCover: 1_500_000,
  /** For the claim letter: what the insurer will usually ask for besides the policy. */
  claimDocuments: [
    lt("FIR की कॉपी", "Copy of the FIR"),
    lt(
      "सरकारी डॉक्टर का विकलांगता प्रमाण पत्र (या मृत्यु प्रमाण पत्र)",
      "Disability certificate from a government doctor (or death certificate)",
    ),
    lt("अस्पताल के कागज़", "Hospital papers"),
  ],
} as const satisfies EntitlementMeta & Record<string, unknown>;

export const PMSBY = {
  id: "pmsby",
  plainName: lt(`${formatInr(20)} वाला बैंक बीमा`, `The ${formatInr(20)} bank insurance`),
  legalName: "Pradhan Mantri Suraksha Bima Yojana (PMSBY)",
  office: lt("उनकी बैंक शाखा", "Their bank branch"),
  documents: [lt("बैंक पासबुक (PMSBY की कटौती वाली)", "Bank passbook (showing the PMSBY debit)")],
  deadlineText: null,
  source: { title: "Pradhan Mantri Suraksha Bima Yojana", url: "https://jansuraksha.gov.in" },
  lastVerified: LAST_VERIFIED,
  exclusiveGroup: null,
  baseUrgency: "low",
  verifyWithLegalAid: false,
  premiumPerYear: 20,
  /** The bank's PMSBY claim-cum-discharge form lists these (jansuraksha.gov.in). */
  claimDocuments: {
    always: [
      lt("PMSBY क्लेम फ़ॉर्म (बैंक शाखा से)", "PMSBY claim-cum-discharge form (from the bank branch)"),
      lt("बैंक पासबुक (PMSBY की कटौती वाली)", "Bank passbook (showing the PMSBY debit)"),
      lt("FIR या पंचनामा", "FIR or panchnama"),
    ],
    disability: [
      lt("सिविल सर्जन का विकलांगता प्रमाण पत्र", "Disability certificate from the Civil Surgeon"),
      lt("अस्पताल की डिस्चार्ज समरी", "Hospital discharge summary"),
    ],
    death: [
      lt("मृत्यु प्रमाण पत्र", "Death certificate"),
      lt("पोस्ट-मॉर्टम रिपोर्ट", "Post-mortem report"),
    ],
  },
  ageRange: { min: 18, max: 70 },
  amounts: { deathOrTotalDisability: 200_000, partialDisability: 100_000 },
} as const satisfies EntitlementMeta & Record<string, unknown>;

export const INTERIM_164A = {
  id: "interim_164a",
  plainName: lt("तुरंत राहत", "Interim relief"),
  legalName: "Compensation to Victims (Interim Relief) Scheme 2026 (MV Act s.164A)",
  office: lt("बीमा कंपनी / ट्रिब्यूनल", "Insurer / tribunal"),
  documents: [],
  deadlineText: null,
  source: {
    title:
      "Compensation to Victims (Interim Relief) Scheme 2026 (MV Act s.164A); Supreme Court (Oct 2026) ordered publicity and Gazette publication",
    url: null,
  },
  lastVerified: LAST_VERIFIED,
  exclusiveGroup: "motor_claim",
  baseUrgency: "low",
  verifyWithLegalAid: true,
  /** Draft figures as reported; the scheme's operational status is unclear. */
  amounts: { death: 200_000, grievous: 100_000 },
} as const satisfies EntitlementMeta & Record<string, unknown>;

export const ENTITLEMENTS: Record<EntitlementId, EntitlementMeta> = {
  pm_rahat: PM_RAHAT,
  hit_and_run: HIT_AND_RUN,
  no_fault_164: NO_FAULT_164,
  mact_166: MACT_166,
  cpa_owner_driver: CPA_OWNER_DRIVER,
  pmsby: PMSBY,
  interim_164a: INTERIM_164A,
};

export const NALSA_NUMBER = "15100";

/** Always-available help numbers (the Madad sheet). */
export const HELPLINES = [
  { id: "emergency", number: "112", label: lt("आपातकालीन मदद", "Emergency") },
  {
    id: "nalsa",
    number: NALSA_NUMBER,
    label: lt("मुफ़्त कानूनी मदद (NALSA)", "Free legal aid (NALSA)"),
  },
  {
    id: "tele_manas",
    number: "14416",
    label: lt("मन की मदद (Tele-MANAS)", "Mental health support (Tele-MANAS)"),
  },
] as const;
