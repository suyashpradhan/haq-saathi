import { lt, type LocalText } from "@/domain/language";

/**
 * Published figures about the problem (CLAUDE.md section 1), with their
 * sources. Use only these; never invent or round new ones.
 */
export type PublicFact = {
  id: string;
  figure: LocalText;
  label: LocalText;
  source: string;
};

export const PROBLEM_FACTS: PublicFact[] = [
  {
    id: "hit_and_run_claims",
    figure: lt("205 दावे", "205 claims"),
    label: lt(
      "2022 में 67,387 हिट-एंड-रन एक्सीडेंट हुए, पर 2022-23 में इस योजना में सिर्फ़ 205 दावे आए",
      "for 67,387 hit-and-run accidents in 2022, under the hit-and-run scheme in FY 2022-23",
    ),
    source: "Supreme Court, S. Rajaseekaran v. Union of India, Jan 2024",
  },
  {
    id: "unaware",
    figure: lt("70%", "70%"),
    label: lt(
      "कम आमदनी वाले परिवारों को मुआवज़ा योजनाओं का पता नहीं (ज़्यादा आमदनी वालों में 63%)",
      "of low-income households do not know these compensation schemes exist (63% of higher-income)",
    ),
    source: "Crashfree India, Jan 2026, via IndiaSpend / The Wire",
  },
  {
    id: "pending",
    figure: lt("3.6 साल", "3.6 years"),
    label: lt(
      "औसत इंतज़ार। ₹80,455 करोड़ के 10.5 लाख दावे अटके हैं",
      "average wait, with 10.5 lakh claims worth ₹80,455 crore pending",
    ),
    source: "Crashfree India, Jan 2026, via IndiaSpend / The Wire",
  },
  {
    id: "deaths",
    figure: lt("1.72 लाख", "1.72 lakh"),
    label: lt(
      "2023 में सड़क हादसों में मौतें, और 4.62 लाख घायल",
      "road deaths in 2023, and 4.62 lakh injured",
    ),
    source: "MoRTH, Road Accidents in India 2023",
  },
];

export const CASHLESS_FACT = {
  text: lt(
    "31 जुलाई 2026 तक मुफ़्त इलाज योजना से सिर्फ़ 22,481 लोगों को फ़ायदा मिला। ओडिशा में 58 केस इसलिए छूट गए क्योंकि पुलिस ने समय पर जवाब नहीं दिया।",
    "Only 22,481 victims had used the free-treatment scheme by 31 July 2026. In Odisha, 58 cases were dropped because the police did not respond in time.",
  ),
  source: "Lok Sabha reply, July 2026",
} as const;
