import { lt, type LocalText } from "@/domain/language";
import {
  CPA_OWNER_DRIVER,
  ENTITLEMENTS,
  HIT_AND_RUN,
  INTERIM_164A,
  NO_FAULT_164,
  PM_RAHAT,
  PMSBY,
} from "./entitlements";
import { formatInr } from "./money";
import { ENTITLEMENT_IDS, type EntitlementId } from "./types";

/**
 * The seven entitlements as a plain overview for the landing page: what each
 * pays, when it applies and the trap to watch for. Built from the same
 * constants the rules engine uses, so the page can never drift from the cards.
 */
export type EntitlementOverview = {
  id: EntitlementId;
  plainName: LocalText;
  legalName: string;
  amount: LocalText;
  appliesWhen: LocalText;
  watchOut: LocalText;
  office: LocalText;
  verify: boolean;
};

const or = (hi: string, en: string) => lt(hi, en);

const DETAILS: Record<EntitlementId, Omit<EntitlementOverview, "id" | "plainName" | "legalName" | "office" | "verify">> = {
  pm_rahat: {
    amount: or(
      `${formatInr(PM_RAHAT.maxCover)} तक मुफ़्त इलाज, ${PM_RAHAT.coverDays} दिन तक`,
      `Cashless treatment up to ${formatInr(PM_RAHAT.maxCover)}, for ${PM_RAHAT.coverDays} days`,
    ),
    appliesWhen: or(
      `किसी भी सड़क पर गाड़ी से एक्सीडेंट, और ${PM_RAHAT.admissionWindowHours} घंटे के अंदर अस्पताल में भर्ती`,
      `Any road accident involving a motor vehicle, admitted to hospital within ${PM_RAHAT.admissionWindowHours} hours`,
    ),
    watchOut: or(
      `पुलिस को ${PM_RAHAT.policeConfirmHours.standard} घंटे में (जान का खतरा हो तो ${PM_RAHAT.policeConfirmHours.lifeThreatening} घंटे में) पुष्टि करनी होती है`,
      `Police must confirm within ${PM_RAHAT.policeConfirmHours.standard} hours (${PM_RAHAT.policeConfirmHours.lifeThreatening} if life-threatening), or the case can drop`,
    ),
  },
  hit_and_run: {
    amount: or(
      `मृत्यु पर ${formatInr(HIT_AND_RUN.amounts.death)}, गंभीर चोट पर ${formatInr(HIT_AND_RUN.amounts.grievous)}`,
      `${formatInr(HIT_AND_RUN.amounts.death)} for a death, ${formatInr(HIT_AND_RUN.amounts.grievous)} for grievous hurt`,
    ),
    appliesWhen: or("टक्कर मारने वाली गाड़ी की पहचान नहीं हुई", "The vehicle that hit them was not identified"),
    watchOut: or(
      "दावा उसी सब-डिविज़न में होता है जहाँ एक्सीडेंट हुआ, फ़ॉर्म I और IV पर",
      "Claim on Form I and IV in the sub-division where the accident happened",
    ),
  },
  no_fault_164: {
    amount: or(
      `मृत्यु पर ${formatInr(NO_FAULT_164.amounts.death)}, गंभीर चोट पर ${formatInr(NO_FAULT_164.amounts.grievous)}`,
      `${formatInr(NO_FAULT_164.amounts.death)} for a death, ${formatInr(NO_FAULT_164.amounts.grievous)} for grievous hurt`,
    ),
    appliesWhen: or("गाड़ी की पहचान हुई और उसका बीमा है", "The vehicle was identified and is insured"),
    watchOut: or(
      "गलती साबित नहीं करनी पड़ती। इसे चुनें या पूरा मुआवज़ा, कानूनी मदद से तय करें",
      "No need to prove fault. Choosing this or full compensation needs legal aid",
    ),
  },
  mact_166: {
    amount: or(
      "ट्रिब्यूनल तय करता है (आमदनी, उम्र, चोट देखकर)",
      "Set by the tribunal (income, age, injury)",
    ),
    appliesWhen: or("गाड़ी की पहचान हुई", "The vehicle was identified"),
    watchOut: or(
      "समय-सीमा पर अभी रोक है, फिर भी जल्दी दावा करें",
      "The time limit is stayed for now; still file early",
    ),
  },
  cpa_owner_driver: {
    amount: or(
      `${formatInr(CPA_OWNER_DRIVER.maxCover)} तक (तय पैमाने पर)`,
      `Up to ${formatInr(CPA_OWNER_DRIVER.maxCover)} (fixed scale)`,
    ),
    appliesWhen: or(
      "पीड़ित अपनी बीमा वाली गाड़ी के मालिक और ड्राइवर थे, लाइसेंस था, और मृत्यु या पूरी स्थायी विकलांगता हुई",
      "The victim owned and drove the insured vehicle with a valid licence, and died or was permanently and totally disabled",
    ),
    watchOut: or("गाड़ी की बीमा पॉलिसी का नंबर चाहिए", "Needs the vehicle's insurance policy number"),
  },
  pmsby: {
    amount: or(
      `मृत्यु या पूरी विकलांगता पर ${formatInr(PMSBY.amounts.deathOrTotalDisability)}, आंशिक पर ${formatInr(PMSBY.amounts.partialDisability)}`,
      `${formatInr(PMSBY.amounts.deathOrTotalDisability)} for death or total disability, ${formatInr(PMSBY.amounts.partialDisability)} for partial`,
    ),
    appliesWhen: or(
      `${PMSBY.ageRange.min}–${PMSBY.ageRange.max} साल, बैंक से जुड़े (${formatInr(PMSBY.premiumPerYear)} सालाना कटौती)`,
      `Aged ${PMSBY.ageRange.min}–${PMSBY.ageRange.max} and enrolled through their bank (${formatInr(PMSBY.premiumPerYear)} a year)`,
    ),
    watchOut: or(
      `पासबुक या SMS में ${formatInr(PMSBY.premiumPerYear)} की PMSBY कटौती देखें`,
      `Look for a ${formatInr(PMSBY.premiumPerYear)} PMSBY debit in the passbook or SMS`,
    ),
  },
  interim_164a: {
    amount: or(
      `मसौदा: मृत्यु पर ${formatInr(INTERIM_164A.amounts.death)}, गंभीर चोट पर ${formatInr(INTERIM_164A.amounts.grievous)}`,
      `Draft: ${formatInr(INTERIM_164A.amounts.death)} for a death, ${formatInr(INTERIM_164A.amounts.grievous)} for grievous injury`,
    ),
    appliesWhen: or("मोटर वाहन कानून के तहत मुआवज़ा माँगने वाले", "Anyone claiming compensation under the Motor Vehicles Act"),
    watchOut: or("यह योजना अभी लागू है या नहीं, साफ़ नहीं। जाँच कर लें", "Not clear yet whether it is in force; always verify"),
  },
};

export const ENTITLEMENT_OVERVIEW: EntitlementOverview[] = ENTITLEMENT_IDS.map((id) => {
  const meta = ENTITLEMENTS[id];
  return {
    id,
    plainName: meta.plainName,
    legalName: meta.legalName,
    office: meta.office,
    verify: meta.verifyWithLegalAid,
    ...DETAILS[id],
  };
});

/** The deadlines that run out in the first hours and weeks, for the landing page timeline. */
export const FIRST_HOURS = {
  hospitalWithinHours: PM_RAHAT.admissionWindowHours,
  policeConfirmHours: PM_RAHAT.policeConfirmHours,
  farMonths: HIT_AND_RUN.farToClaimsOfficerMonths,
} as const;

/** The largest single amounts, for the hero's example. */
export const HEADLINE = {
  freeTreatment: formatInr(PM_RAHAT.maxCover),
  hitAndRunGrievous: formatInr(HIT_AND_RUN.amounts.grievous),
  ownerDriverCover: formatInr(CPA_OWNER_DRIVER.maxCover),
} as const;
