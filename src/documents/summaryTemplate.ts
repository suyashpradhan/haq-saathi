import type { CaseState } from "@/domain/caseState";
import type { Language } from "@/domain/language";
import { formatIstDateTime } from "@/i18n/format";
import type { Phrases } from "@/reply/questions";
import { ACTION_LINES } from "@/reply/templates";
import { formatInrShort } from "@/rules/money";
import type { EntitlementResult, Evaluation } from "@/rules/types";
import { onPaper, paperText, placeText } from "./facts";

const WHAT_HAPPENED: Phrases = {
  hinglish: "{name} ka accident {when} ko {place} par hua.",
  hi: "{name} का एक्सीडेंट {when} को {place} पर हुआ।",
  en: "{name} had an accident on {when} at {place}.",
  kn: "{name} ಅವರಿಗೆ {when} ರಂದು {place} ಬಳಿ ಅಪಘಾತ ಆಯಿತು.",
};

const CONFIRMED: Phrases = {
  hinglish: "Pakka haq: {list}.",
  hi: "पक्का हक़: {list}।",
  en: "Confirmed: {list}.",
  kn: "ಖಚಿತ: {list}.",
};

const UP_TO: Phrases = {
  hinglish: "{name}, {amount} tak",
  hi: "{name}, {amount} तक",
  en: "{name}, up to {amount}",
  kn: "{name}, {amount} ವರೆಗೆ",
};

const POSSIBLE: Phrases = {
  hinglish: "{n} aur haq ban sakte hain. Sab milakar {total} tak, yeh pakka nahi hai.",
  hi: "{n} और हक़ बन सकते हैं। सब मिलाकर {total} तक, यह पक्का नहीं है।",
  en: "{n} more may apply. Up to {total} in all, which is not a promise.",
  kn: "ಇನ್ನೂ {n} ಸಿಗಬಹುದು. ಒಟ್ಟು {total} ವರೆಗೆ, ಇದು ಖಚಿತ ಅಲ್ಲ.",
};

const NEXT: Phrases = {
  hinglish: "Ab sabse pehle:",
  hi: "अब सबसे पहले:",
  en: "What to do first:",
  kn: "ಈಗ ಮೊದಲು:",
};

const fill = (template: string, vars: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");

function entitlementName(e: EntitlementResult, language: Language): string {
  return language === "hi" ? e.plainName.hi : e.plainName.en;
}

/** The spoken summary from fixed phrases: always available, never a new number. */
export function spokenSummaryTemplate(
  state: CaseState,
  evaluation: Evaluation,
  language: Language,
): string {
  const short = language === "hi" ? "hi" : "en";
  const parts: string[] = [];

  const name = paperText(state, "victimName");
  const when = onPaper(state, "accidentTime");
  const place = placeText(state);
  if (name && when && place) {
    parts.push(
      fill(WHAT_HAPPENED[language], {
        name,
        when: formatIstDateTime(when, language),
        place,
      }),
    );
  }

  const confirmed = evaluation.entitlements.filter((e) => e.status === "pakka");
  if (confirmed.length > 0) {
    const list = confirmed.map((e) =>
      e.amountMax === null
        ? entitlementName(e, language)
        : fill(UP_TO[language], {
            name: entitlementName(e, language),
            amount: formatInrShort(e.amountMax, short),
          }),
    );
    parts.push(fill(CONFIRMED[language], { list: list.join("; ") }));
  }

  const possible = evaluation.entitlements.filter((e) => e.status === "ho_sakta_hai").length;
  if (possible > 0) {
    parts.push(
      fill(POSSIBLE[language], {
        n: String(possible),
        total: formatInrShort(evaluation.totalMaxAmount, short),
      }),
    );
  }

  const steps = evaluation.actions.slice(0, 2).map((a) => ACTION_LINES[a.id].base[language]);
  if (steps.length > 0) parts.push(NEXT[language], ...steps);
  return parts.join(" ");
}
