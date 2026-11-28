/**
 * Masks Aadhaar, bank account and card numbers before text is stored or sent
 * to any LLM (CLAUDE.md section 5.8). People read these aloud when stressed.
 * Phone numbers are kept: a witness's number is evidence.
 */

export type RedactionKind = "aadhaar" | "card" | "account";
export type Redaction = { kind: RedactionKind; count: number };
export type Redacted = { text: string; redactions: Redaction[] };

export const MASKS: Record<RedactionKind, string> = {
  aadhaar: "[AADHAAR]",
  card: "[CARD]",
  account: "[ACCOUNT]",
};

/** 13-19 digits, optionally in groups of four. */
const CARD = /(?<![\d\w])\d{4}(?:[ -]?\d{4}){2}[ -]?\d{1,7}(?![\d\w])/g;
/** Aadhaar never starts with 0 or 1; usually read as 4-4-4. */
const AADHAAR = /(?<![\d\w])[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?![\d\w])/g;
/** Bank account numbers run 9 to 18 digits. */
const ACCOUNT = /(?<![\d\w])\d{9,18}(?![\d\w])/g;
/** Indian mobile number: 10 digits starting 6-9. Kept unless it is clearly an account. */
const MOBILE = /^[6-9]\d{9}$/;
const ACCOUNT_WORDS = /(account|a\/c|acc\b|khata|khaata|खाता|ಖಾತೆ)/i;

const digitsOf = (s: string) => s.replace(/\D/g, "");

function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export function redactSensitive(input: string): Redacted {
  const counts: Record<RedactionKind, number> = { aadhaar: 0, card: 0, account: 0 };

  let text = input.replace(CARD, (m) => {
    const d = digitsOf(m);
    if (d.length < 13 || d.length > 19 || !luhn(d)) return m;
    counts.card++;
    return MASKS.card;
  });
  text = text.replace(AADHAAR, () => {
    counts.aadhaar++;
    return MASKS.aadhaar;
  });
  text = text.replace(ACCOUNT, (m, offset: number, whole: string) => {
    const before = whole.slice(Math.max(0, offset - 30), offset);
    if (MOBILE.test(m) && !ACCOUNT_WORDS.test(before)) return m;
    counts.account++;
    return MASKS.account;
  });

  const redactions = (Object.keys(counts) as RedactionKind[])
    .filter((kind) => counts[kind] > 0)
    .map((kind) => ({ kind, count: counts[kind] }));
  return { text, redactions };
}
