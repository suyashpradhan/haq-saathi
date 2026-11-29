import type { Language } from "@/domain/language";

const LOCALE: Record<Language | "ui-hi" | "ui-en", string> = {
  hinglish: "en-IN",
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  "ui-hi": "hi-IN",
  "ui-en": "en-IN",
};

const formatters = new Map<string, Intl.DateTimeFormat>();

/** "28 Nov, 9:40 pm" in India time, whatever the device's time zone. */
export function formatIstDateTime(iso: string, language: Language): string {
  const locale = LOCALE[language];
  let f = formatters.get(locale);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
    formatters.set(locale, f);
  }
  return f.format(new Date(iso));
}

/** "KA05*" -> "KA 05": how a person reads a partial plate aloud. */
export function readablePlate(plate: string): string {
  return plate
    .replace(/\*+$/, "")
    .replace(/^([A-Z]{2})\s*(\d)/i, "$1 $2")
    .trim();
}

/** "29 Nov 2026" for a plain date like a rule's lastVerified. */
export function formatDate(isoDate: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE[language], {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
