import type { FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import { PMSBY } from "@/rules/entitlements";
import { formatInr } from "@/rules/money";

export type Phrases = Record<Language, string>;

const PREMIUM = formatInr(PMSBY.premiumPerYear);

/** The one question the planner chose, said the way a person would ask it. */
export const QUESTION_TEXT: Record<FactKey, Phrases> = {
  accidentTime: {
    hinglish: "Accident kitne baje hua tha?",
    hi: "एक्सीडेंट कितने बजे हुआ था?",
    en: "What time did the accident happen?",
    kn: "ಅಪಘಾತ ಎಷ್ಟು ಗಂಟೆಗೆ ಆಯಿತು?",
  },
  hospitalAdmissionTime: {
    hinglish: "Hospital kitne baje pahunche?",
    hi: "अस्पताल कितने बजे पहुँचे?",
    en: "What time did they reach the hospital?",
    kn: "ಆಸ್ಪತ್ರೆಗೆ ಎಷ್ಟು ಗಂಟೆಗೆ ತಲುಪಿದರು?",
  },
  accidentPlace: {
    hinglish: "Accident kahan hua? Kaunsi sadak ya ilaaka?",
    hi: "एक्सीडेंट कहाँ हुआ? कौन सी सड़क या इलाका?",
    en: "Where did the accident happen? Which road or area?",
    kn: "ಅಪಘಾತ ಎಲ್ಲಿ ಆಯಿತು? ಯಾವ ರಸ್ತೆ ಅಥವಾ ಏರಿಯಾ?",
  },
  victimName: {
    hinglish: "Jinko chot lagi, unka poora naam kya hai?",
    hi: "जिन्हें चोट लगी, उनका पूरा नाम क्या है?",
    en: "What is the full name of the person who was hurt?",
    kn: "ಗಾಯಗೊಂಡವರ ಪೂರ್ತಿ ಹೆಸರು ಏನು?",
  },
  victimAge: {
    hinglish: "Unki umar kitni hai?",
    hi: "उनकी उम्र कितनी है?",
    en: "How old are they?",
    kn: "ಅವರ ವಯಸ್ಸು ಎಷ್ಟು?",
  },
  victimRole: {
    hinglish: "Woh gaadi chala rahe the, peeche baithe the, ya paidal the?",
    hi: "वे गाड़ी चला रहे थे, पीछे बैठे थे, या पैदल थे?",
    en: "Were they driving, riding as a passenger, or walking?",
    kn: "ಅವರು ಗಾಡಿ ಓಡಿಸುತ್ತಿದ್ದರಾ, ಹಿಂದೆ ಕುಳಿತಿದ್ದರಾ, ಅಥವಾ ನಡೆಯುತ್ತಿದ್ದರಾ?",
  },
  victimVehicleType: {
    hinglish: "Woh kis gaadi pe the? Scooter, bike, car ya auto?",
    hi: "वे किस गाड़ी पर थे? स्कूटर, बाइक, कार या ऑटो?",
    en: "What were they on? A scooter, bike, car or auto?",
    kn: "ಅವರು ಯಾವ ಗಾಡಿಯಲ್ಲಿ ಇದ್ದರು? ಸ್ಕೂಟರ್, ಬೈಕ್, ಕಾರ್ ಅಥವಾ ಆಟೋ?",
  },
  victimIsRegisteredOwner: {
    hinglish: "Kya woh gaadi unke apne naam pe hai?",
    hi: "क्या वह गाड़ी उनके अपने नाम पर है?",
    en: "Is that vehicle registered in their own name?",
    kn: "ಆ ಗಾಡಿ ಅವರ ಹೆಸರಿನಲ್ಲೇ ಇದೆಯಾ?",
  },
  victimHasValidLicence: {
    hinglish: "Kya unke paas driving licence hai?",
    hi: "क्या उनके पास ड्राइविंग लाइसेंस है?",
    en: "Do they have a valid driving licence?",
    kn: "ಅವರ ಬಳಿ ಡ್ರೈವಿಂಗ್ ಲೈಸೆನ್ಸ್ ಇದೆಯಾ?",
  },
  offendingVehicleIdentified: {
    hinglish: "Jis gaadi ne takkar maari, uska number kisi ne dekha?",
    hi: "जिस गाड़ी ने टक्कर मारी, उसका नंबर किसी ने देखा?",
    en: "Did anyone see the number of the vehicle that hit them?",
    kn: "ಡಿಕ್ಕಿ ಹೊಡೆದ ಗಾಡಿಯ ನಂಬರ್ ಯಾರಾದರೂ ನೋಡಿದರಾ?",
  },
  offendingVehicleDescription: {
    hinglish: "Takkar maarne wali gaadi kaisi thi? Rang kya tha, truck tha ya car?",
    hi: "टक्कर मारने वाली गाड़ी कैसी थी? रंग क्या था, ट्रक था या कार?",
    en: "What did the vehicle that hit them look like? Its colour, a truck or a car?",
    kn: "ಡಿಕ್ಕಿ ಹೊಡೆದ ಗಾಡಿ ಹೇಗಿತ್ತು? ಯಾವ ಬಣ್ಣ, ಲಾರಿಯಾ ಕಾರಾ?",
  },
  offendingVehicleNumber: {
    hinglish: "Us gaadi ka number thoda sa bhi yaad hai?",
    hi: "उस गाड़ी का नंबर थोड़ा सा भी याद है?",
    en: "Do you remember any part of that vehicle's number?",
    kn: "ಆ ಗಾಡಿಯ ನಂಬರ್ ಸ್ವಲ್ಪವಾದರೂ ನೆನಪಿದೆಯಾ?",
  },
  injurySeverity: {
    hinglish: "Chot kitni gehri hai? Doctor ne kya bataya?",
    hi: "चोट कितनी गहरी है? डॉक्टर ने क्या बताया?",
    en: "How serious is the injury? What did the doctor say?",
    kn: "ಗಾಯ ಎಷ್ಟು ಗಂಭೀರ? ಡಾಕ್ಟರ್ ಏನು ಹೇಳಿದರು?",
  },
  permanentDisabilityKnown: {
    hinglish: "Kya doctor ne kaha ki koi hamesha ki takleef reh sakti hai?",
    hi: "क्या डॉक्टर ने कहा कि कोई हमेशा की तकलीफ़ रह सकती है?",
    en: "Has the doctor said whether there could be a permanent disability?",
    kn: "ಶಾಶ್ವತ ಅಂಗವೈಕಲ್ಯ ಆಗಬಹುದು ಅಂತ ಡಾಕ್ಟರ್ ಏನಾದರೂ ಹೇಳಿದರಾ?",
  },
  hospitalName: {
    hinglish: "Woh kaunse hospital mein hain?",
    hi: "वे किस अस्पताल में हैं?",
    en: "Which hospital are they in?",
    kn: "ಅವರು ಯಾವ ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಇದ್ದಾರೆ?",
  },
  hospitalIsDesignated: {
    hinglish: "Kya hospital ne bataya ki yahan PM-RAHAT mein muft ilaaj milta hai?",
    hi: "क्या अस्पताल ने बताया कि यहाँ PM-RAHAT में मुफ़्त इलाज मिलता है?",
    en: "Has the hospital said it gives free treatment under PM-RAHAT?",
    kn: "ಇಲ್ಲಿ PM-RAHAT ಅಡಿ ಉಚಿತ ಚಿಕಿತ್ಸೆ ಸಿಗುತ್ತದೆ ಅಂತ ಆಸ್ಪತ್ರೆಯವರು ಹೇಳಿದರಾ?",
  },
  firFiled: {
    hinglish: "Kya police mein FIR ho gayi hai?",
    hi: "क्या पुलिस में FIR हो गई है?",
    en: "Has an FIR been filed with the police?",
    kn: "ಪೊಲೀಸರಲ್ಲಿ FIR ಆಗಿದೆಯಾ?",
  },
  firNumber: {
    hinglish: "FIR ka number kya hai?",
    hi: "FIR का नंबर क्या है?",
    en: "What is the FIR number?",
    kn: "FIR ನಂಬರ್ ಏನು?",
  },
  policeStation: {
    hinglish: "FIR kaunse police station mein hui?",
    hi: "FIR किस पुलिस स्टेशन में हुई?",
    en: "Which police station registered the FIR?",
    kn: "FIR ಯಾವ ಪೊಲೀಸ್ ಠಾಣೆಯಲ್ಲಿ ಆಯಿತು?",
  },
  policeConfirmationDone: {
    hinglish: "Kya hospital ne bataya ki police ne system pe confirm kar diya hai?",
    hi: "क्या अस्पताल ने बताया कि पुलिस ने सिस्टम पर पुष्टि कर दी है?",
    en: "Has the hospital told you the police have confirmed the case on the system?",
    kn: "ಪೊಲೀಸರು ಸಿಸ್ಟಮ್‌ನಲ್ಲಿ ದೃಢೀಕರಿಸಿದ್ದಾರೆ ಅಂತ ಆಸ್ಪತ್ರೆಯವರು ಹೇಳಿದರಾ?",
  },
  victimHasBankAccount: {
    hinglish: "Kya unka bank mein khata hai?",
    hi: "क्या उनका बैंक में खाता है?",
    en: "Do they have a bank account?",
    kn: "ಅವರಿಗೆ ಬ್ಯಾಂಕ್ ಖಾತೆ ಇದೆಯಾ?",
  },
  pmsbyDebitSeen: {
    hinglish: `Passbook ya SMS mein ${PREMIUM} ka PMSBY wala kata hua dikhta hai?`,
    hi: `पासबुक या SMS में ${PREMIUM} की PMSBY वाली कटौती दिखती है?`,
    en: `In the passbook or SMS, do you see a ${PREMIUM} debit marked PMSBY?`,
    kn: `ಪಾಸ್‌ಬುಕ್ ಅಥವಾ SMS ನಲ್ಲಿ PMSBY ಅಂತ ${PREMIUM} ಕಡಿತ ಕಾಣಿಸುತ್ತದೆಯಾ?`,
  },
  victimVehicleInsured: {
    hinglish: "Kya unki gaadi ka insurance hai?",
    hi: "क्या उनकी गाड़ी का बीमा है?",
    en: "Is their vehicle insured?",
    kn: "ಅವರ ಗಾಡಿಗೆ ಇನ್ಶೂರೆನ್ಸ್ ಇದೆಯಾ?",
  },
  reporterRelation: {
    hinglish: "Aap unke kya lagte hain?",
    hi: "आप उनके क्या लगते हैं?",
    en: "How are you related to them?",
    kn: "ನೀವು ಅವರಿಗೆ ಏನಾಗಬೇಕು?",
  },
  preferredLanguage: {
    hinglish: "Aap kis bhasha mein baat karna chahenge?",
    hi: "आप किस भाषा में बात करना चाहेंगे?",
    en: "Which language would you like to talk in?",
    kn: "ನೀವು ಯಾವ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಲು ಇಷ್ಟಪಡುತ್ತೀರಿ?",
  },
};

/** docs/PROMPTS.md section 6: read their own words back and ask Haan or Nahi. */
export function confirmationText(
  language: Language,
  quote: string,
  previousQuote?: string,
): string {
  if (previousQuote) {
    switch (language) {
      case "hinglish":
        return `Pehle suna tha "${previousQuote}", ab "${quote}". Kya abhi wala sahi hai? Haan ya nahi boliye.`;
      case "hi":
        return `पहले सुना था "${previousQuote}", अब "${quote}"। क्या अभी वाला सही है? हाँ या नहीं बोलिए।`;
      case "en":
        return `Earlier I heard "${previousQuote}", now "${quote}". Is the new one right? Say yes or no.`;
      case "kn":
        return `ಮೊದಲು "${previousQuote}" ಅಂತ ಕೇಳಿದೆ, ಈಗ "${quote}". ಈಗಿನದು ಸರಿಯಾ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಅಂತ ಹೇಳಿ.`;
    }
  }
  switch (language) {
    case "hinglish":
      return `Aapne kaha "${quote}". Kya ye sahi hai? Haan ya nahi boliye.`;
    case "hi":
      return `आपने कहा "${quote}"। क्या यह सही है? हाँ या नहीं बोलिए।`;
    case "en":
      return `You said "${quote}". Is that right? Say yes or no.`;
    case "kn":
      return `ನೀವು "${quote}" ಅಂತ ಹೇಳಿದಿರಿ. ಇದು ಸರಿಯಾ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಅಂತ ಹೇಳಿ.`;
  }
}
