import type { CaseState } from "@/domain/caseState";
import type { FactKey } from "@/domain/facts";
import { lt, type LocalText } from "@/domain/language";
import {
  CPA_OWNER_DRIVER,
  HIT_AND_RUN,
  INTERIM_164A,
  NALSA_NUMBER,
  NO_FAULT_164,
  PM_RAHAT,
  PMSBY,
} from "./entitlements";
import { checkFact, NO, open, readFact, YES, type Blocker, type Check } from "./factView";
import { FACT_LABELS } from "./labels";
import { formatInr } from "./money";
import type { EntitlementId, EntitlementStatus } from "./types";

const HOUR_MS = 60 * 60 * 1000;
const MOTOR_VEHICLES: ReadonlySet<string> = new Set(["two_wheeler", "car", "auto", "truck", "bus"]);

export type Assessment = {
  id: EntitlementId;
  status: EntitlementStatus;
  amountMax: number | null;
  amountText: LocalText;
  reason: LocalText;
  whatWouldConfirm: LocalText | null;
  blockers: Blocker[];
  factsUsed: FactKey[];
};

/** whenNo is required unless the check can never rule the entitlement out. */
type Condition = { check: Check; whenNo?: LocalText };
type Amount = { max: number | null; text: LocalText };

type DecideOptions = { amount: Amount; factsUsed: FactKey[] } & (
  | { pakka: LocalText; maybe: LocalText }
  /** For rules whose legal status is itself uncertain: never Pakka. */
  | { alwaysMaybe: { reason: LocalText; whatWouldConfirm: LocalText } }
);

const RULED_OUT = lt(
  "आपकी बताई बात से यह लागू नहीं होता।",
  "From what you told us, this does not apply.",
);

function joinList(items: string[], lang: "hi" | "en"): string {
  if (items.length <= 1) return items.join("");
  const and = lang === "hi" ? " और " : " and ";
  return `${items.slice(0, -1).join(", ")}${and}${items[items.length - 1]}`;
}

/** "Pakka karne ke liye" line: custom hints first, then the facts we still need. */
function confirmText(openChecks: Extract<Check, { result: "open" }>[]): LocalText {
  const hints = openChecks.flatMap((c) => (c.hint ? [c.hint] : []));
  const unhinted = openChecks.filter((c) => !c.hint).flatMap((c) => c.blockers);
  const toTell = unique(unhinted.filter((b) => b.kind === "unknown").map((b) => b.key));
  const toConfirm = unique(
    unhinted
      .filter((b) => b.kind === "low_confidence" || b.kind === "conflicting")
      .map((b) => b.key),
  );

  const parts = (lang: "hi" | "en"): string[] => {
    const out = hints.map((h) => h[lang]);
    if (toTell.length > 0) {
      const list = joinList(
        toTell.map((k) => FACT_LABELS[k][lang]),
        lang,
      );
      out.push(lang === "hi" ? `बताइए: ${list}।` : `Tell us ${list}.`);
    }
    if (toConfirm.length > 0) {
      const list = joinList(
        toConfirm.map((k) => FACT_LABELS[k][lang]),
        lang,
      );
      out.push(
        lang === "hi" ? `हाँ या ना में पक्का कीजिए: ${list}।` : `Confirm with yes or no: ${list}.`,
      );
    }
    return out;
  };
  return { hi: parts("hi").join(" "), en: parts("en").join(" ") };
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function decide(id: EntitlementId, conditions: Condition[], opts: DecideOptions): Assessment {
  const base = {
    id,
    amountMax: opts.amount.max,
    amountText: opts.amount.text,
    factsUsed: opts.factsUsed,
  };
  const failed = conditions.find((c) => c.check.result === "no");
  if (failed) {
    return {
      ...base,
      status: "lagu_nahi",
      reason: failed.whenNo ?? RULED_OUT,
      whatWouldConfirm: null,
      blockers: [],
    };
  }
  const openChecks = conditions
    .map((c) => c.check)
    .filter((c): c is Extract<Check, { result: "open" }> => c.result === "open");
  const blockers = openChecks.flatMap((c) => c.blockers);

  if ("alwaysMaybe" in opts) {
    return {
      ...base,
      status: "ho_sakta_hai",
      reason: opts.alwaysMaybe.reason,
      whatWouldConfirm: opts.alwaysMaybe.whatWouldConfirm,
      blockers,
    };
  }
  if (openChecks.length === 0) {
    return { ...base, status: "pakka", reason: opts.pakka, whatWouldConfirm: null, blockers: [] };
  }
  return {
    ...base,
    status: "ho_sakta_hai",
    reason: opts.maybe,
    whatWouldConfirm: confirmText(openChecks),
    blockers,
  };
}

/** Facts this result rests on: only the ones we actually have. */
function present(state: CaseState, keys: FactKey[]): FactKey[] {
  return keys.filter((k) => state.facts[k] !== undefined);
}

/** Amount and condition for schemes that pay by injury: death vs grievous hurt. */
function bySeverity(
  state: CaseState,
  amounts: { death: number; grievous: number },
): { amount: Amount; check: Check } {
  const reading = readFact(state, "injurySeverity");
  const death = formatInr(amounts.death);
  const grievous = formatInr(amounts.grievous);
  if (reading.state === "firm" && reading.value === "death") {
    return {
      amount: { max: amounts.death, text: lt(`${death} (मृत्यु)`, `${death} (death)`) },
      check: YES,
    };
  }
  if (reading.state === "firm" && reading.value !== "minor") {
    return {
      amount: {
        max: amounts.grievous,
        text: lt(`${grievous} (गंभीर चोट)`, `${grievous} (grievous injury)`),
      },
      check: YES,
    };
  }
  const both: Amount = {
    max: Math.max(amounts.death, amounts.grievous),
    text: lt(
      `गंभीर चोट पर ${grievous}, मृत्यु पर ${death}`,
      `${grievous} for grievous injury, ${death} for death`,
    ),
  };
  if (reading.state === "firm") return { amount: both, check: NO };
  return {
    amount: both,
    check: open([
      { key: "injurySeverity", kind: reading.state === "missing" ? "unknown" : reading.why },
    ]),
  };
}

const MINOR_INJURY = lt(
  "यह सिर्फ़ गंभीर चोट या मृत्यु पर मिलता है।",
  "This is only for grievous injury or death.",
);

// --- PM-RAHAT -------------------------------------------------------------

function motorVehicleInvolved(state: CaseState): Check {
  const other = readFact(state, "offendingVehicleIdentified");
  if (other.state === "firm") return YES;
  const own = readFact(state, "victimVehicleType");
  if (own.state === "firm" && MOTOR_VEHICLES.has(own.value)) return YES;
  return open([
    { key: "offendingVehicleIdentified", kind: other.state === "missing" ? "unknown" : other.why },
  ]);
}

function admittedInTime(state: CaseState): Check {
  const accident = readFact(state, "accidentTime");
  const admission = readFact(state, "hospitalAdmissionTime");
  const blockers: Blocker[] = [];
  if (accident.state !== "firm") {
    blockers.push({
      key: "accidentTime",
      kind: accident.state === "missing" ? "unknown" : accident.why,
    });
  }
  if (admission.state !== "firm") {
    blockers.push({
      key: "hospitalAdmissionTime",
      kind: admission.state === "missing" ? "unknown" : admission.why,
    });
  }
  if (accident.state !== "firm" || admission.state !== "firm") return open(blockers);

  const gapMs = Date.parse(admission.value) - Date.parse(accident.value);
  if (gapMs < 0) {
    return open([
      { key: "accidentTime", kind: "conflicting" },
      { key: "hospitalAdmissionTime", kind: "conflicting" },
    ]);
  }
  return gapMs <= PM_RAHAT.admissionWindowHours * HOUR_MS ? YES : NO;
}

function assessPmRahat(state: CaseState): Assessment {
  const hours = PM_RAHAT.admissionWindowHours;
  const designated = readFact(state, "hospitalIsDesignated");
  const conditions: Condition[] = [
    {
      check: motorVehicleInvolved(state),
      whenNo: lt(
        "यह योजना मोटर गाड़ी से हुए एक्सीडेंट के लिए है।",
        "This scheme is for accidents involving a motor vehicle.",
      ),
    },
    {
      check: admittedInTime(state),
      whenNo: lt(
        `अस्पताल पहुँचने में ${hours} घंटे से ज़्यादा लगे, इसलिए यह योजना लागू नहीं।`,
        `They reached hospital more than ${hours} hours after the accident, so this scheme does not apply.`,
      ),
    },
  ];
  if (designated.state === "firm" && !designated.value) {
    conditions.push({
      check: open(
        [{ key: "hospitalIsDesignated", kind: "future_outcome" }],
        lt(
          "यह अस्पताल योजना में नहीं जुड़ा: यहाँ सिर्फ़ शुरुआती इलाज मुफ़्त है। पूरे मुफ़्त इलाज के लिए योजना वाले अस्पताल में भेजने को कहिए।",
          "This hospital is not in the scheme: only stabilisation is free here. Ask to be moved to a scheme hospital for full free treatment.",
        ),
      ),
    });
  }
  const max = formatInr(PM_RAHAT.maxCover);
  return decide("pm_rahat", conditions, {
    pakka: lt(
      `एक्सीडेंट के ${hours} घंटे के अंदर अस्पताल पहुँचे। ${PM_RAHAT.coverDays} दिन तक इलाज मुफ़्त होना चाहिए।`,
      `They reached hospital within ${hours} hours of the accident. Treatment should be free for ${PM_RAHAT.coverDays} days.`,
    ),
    maybe: lt(
      `अगर ${hours} घंटे के अंदर अस्पताल पहुँचे, तो इलाज मुफ़्त है।`,
      `If they reached hospital within ${hours} hours, treatment is free.`,
    ),
    amount: {
      max: PM_RAHAT.maxCover,
      text: lt(
        `${max} तक मुफ़्त इलाज, ${PM_RAHAT.coverDays} दिन तक`,
        `Free treatment up to ${max}, for ${PM_RAHAT.coverDays} days`,
      ),
    },
    factsUsed: present(state, [
      "accidentTime",
      "hospitalAdmissionTime",
      "offendingVehicleIdentified",
      "victimVehicleType",
      "hospitalIsDesignated",
    ]),
  });
}

// --- Hit-and-run ------------------------------------------------------------

const TRACE_PENDING_HIT_AND_RUN = lt(
  "अगर अधूरे नंबर से भी गाड़ी का पता नहीं चलता, तो यह पक्का हो जाएगा।",
  "Becomes Pakka if the vehicle is not traced, even from the partial number.",
);
const TRACE_PENDING_TRIBUNAL = lt(
  "अगर अधूरे नंबर से गाड़ी का पता चल जाता है, तो यह पक्का हो जाएगा।",
  "Becomes Pakka if the vehicle is traced from the partial number.",
);

function assessHitAndRun(state: CaseState): Assessment {
  const severity = bySeverity(state, HIT_AND_RUN.amounts);
  return decide(
    "hit_and_run",
    [
      {
        check: checkFact(
          state,
          "offendingVehicleIdentified",
          (v) => (v === "partial" ? "open" : v === "no"),
          TRACE_PENDING_HIT_AND_RUN,
        ),
        whenNo: lt(
          "टक्कर मारने वाली गाड़ी का पता है, इसलिए ट्रिब्यूनल वाला दावा लागू होगा।",
          "The vehicle that hit them is known, so a tribunal claim applies instead.",
        ),
      },
      { check: severity.check, whenNo: MINOR_INJURY },
    ],
    {
      pakka: lt(
        "टक्कर मारने वाली गाड़ी का पता नहीं चला। यह मुआवज़ा सरकारी योजना से मिलता है।",
        "The vehicle that hit them was not identified. This is paid under a government scheme.",
      ),
      maybe: lt(
        "अगर टक्कर मारने वाली गाड़ी का पता नहीं चलता, तो यह मुआवज़ा मिल सकता है।",
        "If the vehicle that hit them is not traced, this compensation can apply.",
      ),
      amount: severity.amount,
      factsUsed: present(state, [
        "offendingVehicleIdentified",
        "offendingVehicleNumber",
        "injurySeverity",
      ]),
    },
  );
}

// --- Tribunal claims (s.164 no-fault, s.166 full) ---------------------------

function vehicleKnown(state: CaseState): Condition {
  return {
    check: checkFact(
      state,
      "offendingVehicleIdentified",
      (v) => (v === "partial" ? "open" : v === "yes"),
      TRACE_PENDING_TRIBUNAL,
    ),
    whenNo: lt(
      "टक्कर मारने वाली गाड़ी का पता नहीं, इसलिए हिट-एंड-रन मुआवज़ा लागू होगा।",
      "The vehicle that hit them is not identified, so hit-and-run compensation applies instead.",
    ),
  };
}

const CHOOSE_CLAIM = lt(
  `कौन सा दावा करें, यह मुफ़्त कानूनी मदद (${NALSA_NUMBER}) से पूछिए।`,
  `Ask free legal aid (${NALSA_NUMBER}) which claim to choose.`,
);

function assessNoFault164(state: CaseState): Assessment {
  const severity = bySeverity(state, NO_FAULT_164.amounts);
  return decide(
    "no_fault_164",
    [vehicleKnown(state), { check: severity.check, whenNo: MINOR_INJURY }],
    {
      pakka: lt(
        `गाड़ी का पता है। गलती साबित करने की ज़रूरत नहीं। ${CHOOSE_CLAIM.hi}`,
        `The vehicle is known. No need to prove fault. ${CHOOSE_CLAIM.en}`,
      ),
      maybe: lt(
        "अगर गाड़ी का पता चल जाता है, तो बिना गलती साबित किए यह मुआवज़ा मिल सकता है।",
        "If the vehicle is traced, this can be claimed without proving fault.",
      ),
      amount: severity.amount,
      factsUsed: present(state, [
        "offendingVehicleIdentified",
        "offendingVehicleNumber",
        "injurySeverity",
      ]),
    },
  );
}

function assessMact166(state: CaseState): Assessment {
  return decide("mact_166", [vehicleKnown(state)], {
    pakka: lt(
      "गाड़ी का पता है। ट्रिब्यूनल आमदनी, उम्र और चोट देखकर राशि तय करेगा। जल्दी दावा करें।",
      "The vehicle is known. The tribunal decides the amount from income, age and injury. File early.",
    ),
    maybe: lt(
      "अगर गाड़ी का पता चल जाता है, तो ट्रिब्यूनल में पूरा मुआवज़ा माँग सकते हैं।",
      "If the vehicle is traced, full compensation can be claimed at the tribunal.",
    ),
    amount: { max: null, text: lt("राशि ट्रिब्यूनल तय करेगा", "The tribunal decides the amount") },
    factsUsed: present(state, ["offendingVehicleIdentified", "offendingVehicleNumber"]),
  });
}

// --- Owner-driver cover and PMSBY: only for death or permanent disability ----

const DISABILITY_PENDING = lt(
  "अगर डॉक्टर हमेशा की विकलांगता लिखते हैं (या मृत्यु हो), तभी यह मिलेगा।",
  "Only if doctors certify permanent disability (or in case of death).",
);
const NOT_NOW = lt(
  "हमेशा की विकलांगता नहीं है, इसलिए अभी लागू नहीं।",
  "There is no permanent disability, so it does not apply now.",
);

function seriousOutcome(state: CaseState): Check {
  const severity = readFact(state, "injurySeverity");
  if (severity.state === "firm" && severity.value === "death") return YES;
  if (severity.state === "firm" && severity.value === "minor") return NO;
  return checkFact(
    state,
    "permanentDisabilityKnown",
    (v) => (v === "unknown_yet" ? "open" : v === "yes"),
    DISABILITY_PENDING,
  );
}

function assessCpa(state: CaseState): Assessment {
  const max = formatInr(CPA_OWNER_DRIVER.maxCover);
  return decide(
    "cpa_owner_driver",
    [
      {
        check: checkFact(state, "victimRole", (v) => v === "driver"),
        whenNo: lt(
          "यह कवर सिर्फ़ गाड़ी चला रहे मालिक के लिए है।",
          "This cover is only for the owner who was driving.",
        ),
      },
      {
        check: checkFact(state, "victimVehicleType", (v) => MOTOR_VEHICLES.has(v)),
        whenNo: lt(
          "यह कवर मोटर गाड़ी के बीमा से आता है।",
          "This cover comes with motor vehicle insurance.",
        ),
      },
      {
        check: checkFact(state, "victimIsRegisteredOwner", (v) => v),
        whenNo: lt("गाड़ी उनके नाम पर नहीं है।", "The vehicle is not in their name."),
      },
      {
        check: checkFact(state, "victimVehicleInsured", (v) => v),
        whenNo: lt("गाड़ी का बीमा नहीं है।", "The vehicle is not insured."),
      },
      {
        check: checkFact(state, "victimHasValidLicence", (v) => v),
        whenNo: lt(
          "उनके पास वैध ड्राइविंग लाइसेंस नहीं था।",
          "They did not hold a valid driving licence.",
        ),
      },
      { check: seriousOutcome(state), whenNo: NOT_NOW },
    ],
    {
      pakka: lt(
        "वे अपनी बीमा वाली गाड़ी खुद चला रहे थे। उनकी बीमा कंपनी से यह कवर मिलना चाहिए।",
        "They were driving their own insured vehicle. Their insurer should pay this cover.",
      ),
      maybe: lt(
        "वे अपनी बीमा वाली गाड़ी चला रहे थे। हमेशा की विकलांगता होने पर यह कवर मिल सकता है।",
        "They were driving their own insured vehicle. This cover can apply if there is permanent disability.",
      ),
      amount: {
        max: CPA_OWNER_DRIVER.maxCover,
        text: lt(`${max} तक (तय पैमाने से)`, `Up to ${max} (fixed scale)`),
      },
      factsUsed: present(state, [
        "victimRole",
        "victimVehicleType",
        "victimIsRegisteredOwner",
        "victimVehicleInsured",
        "victimHasValidLicence",
        "injurySeverity",
        "permanentDisabilityKnown",
      ]),
    },
  );
}

function assessPmsby(state: CaseState): Assessment {
  const { min, max } = PMSBY.ageRange;
  const full = formatInr(PMSBY.amounts.deathOrTotalDisability);
  const partial = formatInr(PMSBY.amounts.partialDisability);
  const premium = formatInr(PMSBY.premiumPerYear);
  return decide(
    "pmsby",
    [
      {
        check: checkFact(state, "victimAge", (age) => age >= min && age <= max),
        whenNo: lt(
          `यह बीमा ${min} से ${max} साल की उम्र तक है।`,
          `This insurance covers ages ${min} to ${max}.`,
        ),
      },
      {
        check: checkFact(state, "victimHasBankAccount", (v) => v),
        whenNo: lt(
          "यह बीमा बैंक खाते से जुड़ता है, और खाता नहीं है।",
          "This insurance comes through a bank account, and there is none.",
        ),
      },
      {
        check: checkFact(
          state,
          "pmsbyDebitSeen",
          (v) => v,
          lt(
            `पासबुक या बैंक SMS में ${premium} की PMSBY कटौती देखिए (अक्सर मई-जून में)।`,
            `Look for a ${premium} PMSBY debit in the passbook or bank SMS (usually around May-June).`,
          ),
        ),
        whenNo: lt(
          `पासबुक में ${premium} की PMSBY कटौती नहीं मिली।`,
          `No ${premium} PMSBY debit was found in the passbook.`,
        ),
      },
      { check: seriousOutcome(state), whenNo: NOT_NOW },
    ],
    {
      pakka: lt(
        "बैंक से PMSBY बीमा जुड़ा है और नुकसान इसके दायरे में है। बैंक शाखा में दावा कीजिए।",
        "PMSBY is active through the bank and the harm is covered. Claim at the bank branch.",
      ),
      maybe: lt(
        `अगर बैंक से ${premium} वाला PMSBY बीमा जुड़ा है, तो मृत्यु या हमेशा की विकलांगता पर यह मिलता है।`,
        `If the ${premium} PMSBY insurance is active through the bank, it pays for death or permanent disability.`,
      ),
      amount: {
        max: PMSBY.amounts.deathOrTotalDisability,
        text: lt(
          `मृत्यु या पूरी विकलांगता पर ${full}, आंशिक विकलांगता पर ${partial}`,
          `${full} for death or total permanent disability, ${partial} for partial`,
        ),
      },
      factsUsed: present(state, [
        "victimAge",
        "victimHasBankAccount",
        "pmsbyDebitSeen",
        "injurySeverity",
        "permanentDisabilityKnown",
      ]),
    },
  );
}

function assessInterim164a(state: CaseState): Assessment {
  const severity = bySeverity(state, INTERIM_164A.amounts);
  // Uncertain in law, so never Pakka; but its amounts exist only for grievous injury or death.
  return decide("interim_164a", [{ check: severity.check, whenNo: MINOR_INJURY }], {
    amount: severity.amount,
    factsUsed: present(state, ["injurySeverity"]),
    alwaysMaybe: {
      reason: lt(
        "यह नई योजना है। राशि अभी ड्राफ़्ट के हिसाब से है, और यह लागू हुई या नहीं, साफ़ नहीं है।",
        "This is a new scheme. The amounts are from the draft, and it is not clear yet whether it is running.",
      ),
      whatWouldConfirm: lt(
        `सरकारी गज़ट में छपने और लागू होने पर। मुफ़्त कानूनी मदद (${NALSA_NUMBER}) से पूछिए।`,
        `Once it is published in the Gazette and running. Ask free legal aid (${NALSA_NUMBER}).`,
      ),
    },
  });
}

export const ASSESSORS: Record<EntitlementId, (state: CaseState) => Assessment> = {
  pm_rahat: assessPmRahat,
  hit_and_run: assessHitAndRun,
  no_fault_164: assessNoFault164,
  mact_166: assessMact166,
  cpa_owner_driver: assessCpa,
  pmsby: assessPmsby,
  interim_164a: assessInterim164a,
};
