import type { UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { CASHLESS_FACT, PROBLEM_FACTS } from "@/rules/publicFacts";
import { Section } from "./Section";

/** The size of the problem, then why the first hours matter. Every figure is sourced. */
export function ProblemSection({ lang }: { lang: UiLanguage }) {
  const p = landing.problem;
  const h = landing.hours;
  return (
    <>
      <Section id="problem" title={p.heading[lang]} intro={p.intro[lang]}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEM_FACTS.map((f) => (
            <li key={f.id} className="border-line bg-canvas flex flex-col rounded-xl border p-5">
              <p className="text-primary text-[2.25rem] leading-none font-bold tabular-nums">
                {f.figure[lang]}
              </p>
              <p className="mt-3 text-lg leading-snug">{f.label[lang]}</p>
              <p className="text-ink-soft mt-auto pt-4 text-sm">
                {p.sourceLabel[lang]}: {f.source}
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="hours" title={h.heading[lang]} intro={h.intro[lang]} tone="canvas">
        <ol className="grid gap-4 md:grid-cols-5">
          {h.steps.map((s, i) => (
            <li key={i} className="bg-surface border-line relative rounded-xl border p-4">
              <p className="text-urgent text-base font-bold">{s.when[lang]}</p>
              <p className="mt-2 text-base leading-snug">{s.what[lang]}</p>
            </li>
          ))}
        </ol>
        <p className="border-maybe bg-maybe-soft mt-6 max-w-4xl border-l-4 px-5 py-4 text-lg leading-snug">
          {CASHLESS_FACT.text[lang]}
          <span className="text-ink-soft mt-1 block text-sm">
            {p.sourceLabel[lang]}: {CASHLESS_FACT.source}
          </span>
        </p>
      </Section>
    </>
  );
}
