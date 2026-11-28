const INR = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹1,50,000 (Indian digit grouping). */
export function formatInr(amount: number): string {
  return `₹${INR.format(amount)}`;
}

/** ₹1.5 lakh / ₹1.5 लाख for one lakh and above; full figure below that. */
export function formatInrShort(amount: number, lang: "hi" | "en"): string {
  if (amount < 100_000) return formatInr(amount);
  const lakh = amount / 100_000;
  const figure = Number.isInteger(lakh) ? String(lakh) : lakh.toFixed(1).replace(/\.0$/, "");
  return `₹${figure} ${lang === "hi" ? "लाख" : "lakh"}`;
}
