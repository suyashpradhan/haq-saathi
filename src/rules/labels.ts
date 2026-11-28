import type { FactKey } from "@/domain/facts";
import { lt, type LocalText } from "@/domain/language";
import { PMSBY } from "./entitlements";
import { formatInr } from "./money";

/** Plain names for each fact, used in "what would make it Pakka" lines. */
export const FACT_LABELS: Record<FactKey, LocalText> = {
  accidentTime: lt("एक्सीडेंट का समय", "the time of the accident"),
  hospitalAdmissionTime: lt("अस्पताल पहुँचने का समय", "the time they reached hospital"),
  accidentPlace: lt("एक्सीडेंट की जगह", "the place of the accident"),
  victimName: lt("घायल व्यक्ति का नाम", "the injured person's name"),
  victimAge: lt("उनकी उम्र", "their age"),
  victimRole: lt(
    "वे गाड़ी चला रहे थे, पीछे बैठे थे या पैदल थे",
    "whether they were driving, a passenger or walking",
  ),
  victimVehicleType: lt("उनकी गाड़ी कौन सी थी", "which vehicle they were on"),
  victimIsRegisteredOwner: lt("गाड़ी उनके नाम पर है या नहीं", "whether the vehicle is in their name"),
  victimHasValidLicence: lt("उनका ड्राइविंग लाइसेंस", "their driving licence"),
  offendingVehicleIdentified: lt(
    "टक्कर मारने वाली गाड़ी का पता है या नहीं",
    "whether the other vehicle is known",
  ),
  offendingVehicleDescription: lt("दूसरी गाड़ी कैसी थी", "what the other vehicle looked like"),
  offendingVehicleNumber: lt("दूसरी गाड़ी का नंबर", "the other vehicle's number"),
  injurySeverity: lt("चोट कितनी गंभीर है", "how serious the injury is"),
  permanentDisabilityKnown: lt(
    "हमेशा की विकलांगता (डॉक्टर बताएँगे)",
    "permanent disability (doctors will say)",
  ),
  hospitalName: lt("अस्पताल का नाम", "the hospital's name"),
  hospitalIsDesignated: lt("अस्पताल योजना में जुड़ा है या नहीं", "whether the hospital is in the scheme"),
  firFiled: lt("FIR दर्ज हुई या नहीं", "whether the FIR is filed"),
  firNumber: lt("FIR नंबर", "the FIR number"),
  policeStation: lt("पुलिस थाना", "the police station"),
  policeConfirmationDone: lt(
    "पुलिस ने अस्पताल को पुष्टि दी या नहीं",
    "whether police confirmed to the hospital",
  ),
  victimHasBankAccount: lt("उनका बैंक खाता", "their bank account"),
  pmsbyDebitSeen: lt(
    `पासबुक में ${formatInr(PMSBY.premiumPerYear)} की PMSBY कटौती`,
    `a ${formatInr(PMSBY.premiumPerYear)} PMSBY debit in the passbook`,
  ),
  victimVehicleInsured: lt("उनकी गाड़ी का बीमा", "their vehicle insurance"),
  reporterRelation: lt("आपका उनसे रिश्ता", "your relation to them"),
  preferredLanguage: lt("बात करने की भाषा", "the language to talk in"),
};
