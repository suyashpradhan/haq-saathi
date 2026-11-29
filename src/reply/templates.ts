import type { Language } from "@/domain/language";
import type { ActionId } from "@/rules/types";
import type { Phrases } from "./questions";

/** The one emotional line, said once at the start (CLAUDE.md section 9). */
export const GREETING: Phrases = {
  hinglish: "Aap akele nahi hain. Ek ek karke samajhte hain. Bataiye, kya hua?",
  hi: "आप अकेले नहीं हैं। एक-एक करके समझते हैं। बताइए, क्या हुआ?",
  en: "You are not alone. Let us go one step at a time. Tell me what happened.",
  kn: "ನೀವು ಒಬ್ಬರೇ ಅಲ್ಲ. ಒಂದೊಂದಾಗಿ ತಿಳಿದುಕೊಳ್ಳೋಣ. ಏನಾಯಿತು ಹೇಳಿ.",
};

export const GENTLE: Phrases = {
  hinglish: "Aap fikar mat kijiye, hum saath hain.",
  hi: "आप फ़िक्र मत कीजिए, हम साथ हैं।",
  en: "Please don't worry, we are with you.",
  kn: "ಚಿಂತೆ ಮಾಡಬೇಡಿ, ನಾವು ಜೊತೆಗಿದ್ದೇವೆ.",
};

export const UNDERSTOOD: Phrases = {
  hinglish: "Samajh gaye.",
  hi: "समझ गए।",
  en: "Got it.",
  kn: "ಅರ್ಥ ಆಯಿತು.",
};

export const NOT_UNDERSTOOD: Phrases = {
  hinglish: "Maaf kijiye, theek se samajh nahi aaya. Thode aasaan shabdon mein phir se boliye.",
  hi: "माफ़ कीजिए, ठीक से समझ नहीं आया। थोड़े आसान शब्दों में फिर से बोलिए।",
  en: "Sorry, I did not understand that well. Please say it again in simple words.",
  kn: "ಕ್ಷಮಿಸಿ, ಸರಿಯಾಗಿ ಅರ್ಥ ಆಗಲಿಲ್ಲ. ಸರಳವಾಗಿ ಇನ್ನೊಮ್ಮೆ ಹೇಳಿ.",
};

export const NOTHING_TO_ASK: Phrases = {
  hinglish: "Abhi ke liye itna kaafi hai. Kuch aur yaad aaye to boliye.",
  hi: "अभी के लिए इतना काफ़ी है। कुछ और याद आए तो बोलिए।",
  en: "That is enough for now. Tell me if you remember anything else.",
  kn: "ಸದ್ಯಕ್ಕೆ ಇಷ್ಟು ಸಾಕು. ಇನ್ನೇನಾದರೂ ನೆನಪಾದರೆ ಹೇಳಿ.",
};

/** Short, spoken versions of the urgent actions. {clock} is time left, from the rules engine. */
export const ACTION_LINES: Record<ActionId, { base: Phrases; withClock: Phrases }> = {
  reach_hospital: {
    base: {
      hinglish: "Jaldi hospital mein bharti karaiye, tabhi ilaaj muft hoga.",
      hi: "जल्दी अस्पताल में भर्ती कराइए, तभी इलाज मुफ़्त होगा।",
      en: "Get them admitted to a hospital quickly so the treatment is free.",
      kn: "ಬೇಗ ಆಸ್ಪತ್ರೆಗೆ ದಾಖಲಿಸಿ, ಆಗ ಚಿಕಿತ್ಸೆ ಉಚಿತ.",
    },
    withClock: {
      hinglish: "Jaldi hospital mein bharti karaiye, {clock} bache hain, tabhi ilaaj muft hoga.",
      hi: "जल्दी अस्पताल में भर्ती कराइए, {clock} बचे हैं, तभी इलाज मुफ़्त होगा।",
      en: "Get them admitted to a hospital within {clock} so the treatment is free.",
      kn: "{clock} ಒಳಗೆ ಆಸ್ಪತ್ರೆಗೆ ದಾಖಲಿಸಿ, ಆಗ ಚಿಕಿತ್ಸೆ ಉಚಿತ.",
    },
  },
  file_fir: {
    base: {
      hinglish: "Aaj hi police mein FIR karwaiye.",
      hi: "आज ही पुलिस में FIR करवाइए।",
      en: "Get an FIR filed with the police today.",
      kn: "ಇವತ್ತೇ ಪೊಲೀಸರಲ್ಲಿ FIR ಮಾಡಿಸಿ.",
    },
    withClock: {
      hinglish: "Aaj hi police mein FIR karwaiye.",
      hi: "आज ही पुलिस में FIR करवाइए।",
      en: "Get an FIR filed with the police today.",
      kn: "ಇವತ್ತೇ ಪೊಲೀಸರಲ್ಲಿ FIR ಮಾಡಿಸಿ.",
    },
  },
  register_pm_rahat: {
    base: {
      hinglish: "Hospital desk pe kahiye ki PM-RAHAT mein muft ilaaj ke liye register karein.",
      hi: "अस्पताल के डेस्क पर कहिए कि PM-RAHAT में मुफ़्त इलाज के लिए रजिस्टर करें।",
      en: "Ask the hospital desk to register them for free treatment under PM-RAHAT.",
      kn: "PM-RAHAT ಅಡಿ ಉಚಿತ ಚಿಕಿತ್ಸೆಗೆ ನೋಂದಾಯಿಸಲು ಆಸ್ಪತ್ರೆ ಡೆಸ್ಕ್‌ನಲ್ಲಿ ಕೇಳಿ.",
    },
    withClock: {
      hinglish: "Hospital desk pe kahiye ki PM-RAHAT mein muft ilaaj ke liye register karein.",
      hi: "अस्पताल के डेस्क पर कहिए कि PM-RAHAT में मुफ़्त इलाज के लिए रजिस्टर करें।",
      en: "Ask the hospital desk to register them for free treatment under PM-RAHAT.",
      kn: "PM-RAHAT ಅಡಿ ಉಚಿತ ಚಿಕಿತ್ಸೆಗೆ ನೋಂದಾಯಿಸಲು ಆಸ್ಪತ್ರೆ ಡೆಸ್ಕ್‌ನಲ್ಲಿ ಕೇಳಿ.",
    },
  },
  police_confirm_pm_rahat: {
    base: {
      hinglish: "Police ko muft ilaaj ke liye system pe confirm karna hai.",
      hi: "पुलिस को मुफ़्त इलाज के लिए सिस्टम पर पुष्टि करनी है।",
      en: "The police must confirm the free treatment on the system.",
      kn: "ಉಚಿತ ಚಿಕಿತ್ಸೆಗಾಗಿ ಪೊಲೀಸರು ಸಿಸ್ಟಮ್‌ನಲ್ಲಿ ದೃಢೀಕರಿಸಬೇಕು.",
    },
    withClock: {
      hinglish: "Police ko muft ilaaj ke liye system pe confirm karna hai, {clock} bache hain.",
      hi: "पुलिस को मुफ़्त इलाज के लिए सिस्टम पर पुष्टि करनी है, {clock} बचे हैं।",
      en: "The police must confirm the free treatment on the system within {clock}.",
      kn: "ಉಚಿತ ಚಿಕಿತ್ಸೆಗಾಗಿ ಪೊಲೀಸರು {clock} ಒಳಗೆ ಸಿಸ್ಟಮ್‌ನಲ್ಲಿ ದೃಢೀಕರಿಸಬೇಕು.",
    },
  },
  record_witness: {
    base: {
      hinglish: "Jisne accident dekha, unki baat abhi record kar lijiye.",
      hi: "जिसने एक्सीडेंट देखा, उनकी बात अभी रिकॉर्ड कर लीजिए।",
      en: "Record the person who saw the accident, right now.",
      kn: "ಅಪಘಾತ ನೋಡಿದವರ ಮಾತನ್ನು ಈಗಲೇ ರೆಕಾರ್ಡ್ ಮಾಡಿ.",
    },
    withClock: {
      hinglish: "Jisne accident dekha, unki baat abhi record kar lijiye.",
      hi: "जिसने एक्सीडेंट देखा, उनकी बात अभी रिकॉर्ड कर लीजिए।",
      en: "Record the person who saw the accident, right now.",
      kn: "ಅಪಘಾತ ನೋಡಿದವರ ಮಾತನ್ನು ಈಗಲೇ ರೆಕಾರ್ಡ್ ಮಾಡಿ.",
    },
  },
  request_far: {
    base: {
      hinglish: "Police se kahiye ki First Accident Report claim officer ko bhejein.",
      hi: "पुलिस से कहिए कि First Accident Report क्लेम अधिकारी को भेजें।",
      en: "Ask the police to send the First Accident Report to the claims officer.",
      kn: "First Accident Report ಅನ್ನು ಕ್ಲೇಮ್ ಅಧಿಕಾರಿಗೆ ಕಳುಹಿಸಲು ಪೊಲೀಸರಿಗೆ ಹೇಳಿ.",
    },
    withClock: {
      hinglish: "Police se kahiye ki First Accident Report claim officer ko bhejein.",
      hi: "पुलिस से कहिए कि First Accident Report क्लेम अधिकारी को भेजें।",
      en: "Ask the police to send the First Accident Report to the claims officer.",
      kn: "First Accident Report ಅನ್ನು ಕ್ಲೇಮ್ ಅಧಿಕಾರಿಗೆ ಕಳುಹಿಸಲು ಪೊಲೀಸರಿಗೆ ಹೇಳಿ.",
    },
  },
};

const DAYS: Phrases = { hinglish: "{n} din", hi: "{n} दिन", en: "{n} days", kn: "{n} ದಿನ" };
const HOURS: Phrases = { hinglish: "{n} ghante", hi: "{n} घंटे", en: "{n} hours", kn: "{n} ಗಂಟೆ" };
const ONE_HOUR: Phrases = { hinglish: "1 ghanta", hi: "1 घंटा", en: "1 hour", kn: "1 ಗಂಟೆ" };
const MINUTES: Phrases = {
  hinglish: "{n} minute",
  hi: "{n} मिनट",
  en: "{n} minutes",
  kn: "{n} ನಿಮಿಷ",
};

/** Time left on a clock, rounded down so we never promise more time than there is. */
export function timeLeftText(msRemaining: number, language: Language): string | null {
  if (msRemaining <= 0) return null;
  const hours = Math.floor(msRemaining / 3_600_000);
  // Past two days, hours are hard to picture ("714 hours"); days read at a glance.
  if (hours >= 48) return DAYS[language].replace("{n}", String(Math.floor(hours / 24)));
  if (hours >= 2) return HOURS[language].replace("{n}", String(hours));
  if (hours === 1) return ONE_HOUR[language];
  const minutes = Math.max(1, Math.floor(msRemaining / 60_000));
  return MINUTES[language].replace("{n}", String(minutes));
}
