import type { CaseState } from "@/domain/caseState";
import type { UiLanguage } from "@/i18n";
import { formatIstDateTime } from "@/i18n/format";
import { NALSA_NUMBER } from "@/rules/entitlements";
import { formatInrShort } from "@/rules/money";
import type { Evaluation } from "@/rules/types";
import { onPaper, paperText, placeText } from "./facts";

const WORDS = {
  hi: {
    title: "हक़ साथी: केस की जानकारी",
    accident: "एक्सीडेंट",
    pakka: "पक्का",
    maybe: "हो सकता है",
    total: "सब मिलाकर {total} तक (पक्का नहीं)",
    next: "अभी करना है",
    disclaimer: `जानकारी है, कानूनी सलाह नहीं। मुफ़्त कानूनी मदद: ${NALSA_NUMBER}`,
  },
  en: {
    title: "Haq Saathi: case summary",
    accident: "Accident",
    pakka: "Confirmed",
    maybe: "Possible",
    total: "Up to {total} in all (not a promise)",
    next: "To do now",
    disclaimer: `Information, not legal advice. Free legal aid: ${NALSA_NUMBER}`,
  },
} as const;

/** A short text for WhatsApp. No account numbers: we never hold any. */
export function shareText(state: CaseState, evaluation: Evaluation, lang: UiLanguage): string {
  const w = WORDS[lang];
  const name = paperText(state, "victimName");
  const when = onPaper(state, "accidentTime");
  const place = placeText(state);
  const lines: string[] = [w.title];

  const about = [name, when ? formatIstDateTime(when, lang) : null, place].filter(Boolean);
  if (about.length > 0) lines.push(`${w.accident}: ${about.join(", ")}`);

  for (const status of ["pakka", "ho_sakta_hai"] as const) {
    const items = evaluation.entitlements.filter((e) => e.status === status);
    if (items.length === 0) continue;
    lines.push("", `${status === "pakka" ? w.pakka : w.maybe}:`);
    for (const e of items) lines.push(`- ${e.plainName[lang]}: ${e.amountText[lang]}`);
  }
  if (evaluation.totalMaxAmount > 0) {
    lines.push("", w.total.replace("{total}", formatInrShort(evaluation.totalMaxAmount, lang)));
  }

  const steps = evaluation.actions.slice(0, 3);
  if (steps.length > 0) {
    lines.push("", `${w.next}:`, ...steps.map((a) => `- ${a.text[lang]}`));
  }
  lines.push("", w.disclaimer);
  return lines.join("\n");
}

export function whatsAppLink(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
