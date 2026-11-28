import type { Language } from "@/domain/language";

export type SpeechLocale = "hi-IN" | "en-IN" | "kn-IN";

/** Hinglish is spoken Hindi, so speech services hear and speak it as hi-IN. */
export function toSpeechLocale(language: Language): SpeechLocale {
  switch (language) {
    case "en":
      return "en-IN";
    case "kn":
      return "kn-IN";
    case "hi":
    case "hinglish":
      return "hi-IN";
  }
}

const DEVANAGARI = /[ऀ-ॿ]/g;
const KANNADA = /[ಀ-೿]/g;
const LATIN = /[A-Za-z]/g;

const count = (text: string, re: RegExp) => text.match(re)?.length ?? 0;

/**
 * Maps a detected locale to our languages. Hindi written mostly in Roman
 * letters is Hinglish; that is how the reply should come back.
 */
export function fromSpeechLocale(locale: string | null | undefined, text: string): Language {
  const code = locale?.toLowerCase() ?? "";
  // Any Kannada script is a strong signal: English words in it are just code-mixing.
  const kannada = count(text, KANNADA);
  if (code.startsWith("kn") || (kannada > 0 && kannada >= count(text, DEVANAGARI))) return "kn";
  if (code.startsWith("en")) return "en";
  if (code.startsWith("hi") || count(text, DEVANAGARI) > 0) {
    return count(text, LATIN) > count(text, DEVANAGARI) ? "hinglish" : "hi";
  }
  return count(text, LATIN) > 0 ? "hinglish" : "hi";
}
