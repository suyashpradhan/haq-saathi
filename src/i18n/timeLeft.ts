import type { Language } from "@/domain/language";

type Phrases = Record<Language, string>;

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
