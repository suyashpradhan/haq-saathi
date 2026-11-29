"use client";

import type { CaseState } from "@/domain/caseState";
import { FACT_KEYS } from "@/domain/facts";
import { t, type Messages, type UiLanguage } from "@/i18n";
import { formatFactValue } from "@/i18n/factValue";
import { factLabel } from "./GawahTab";

const SOURCE_KEY = { user: "saidByUser", witness: "saidByWitness", diary: "saidInDiary" } as const;
const STATUS = {
  heard: { key: "factHeard", cls: "bg-nahi-soft text-nahi" },
  confirmed: { key: "factConfirmed", cls: "bg-pakka-soft text-pakka" },
  conflicting: { key: "factConflicting", cls: "bg-urgent-soft text-urgent" },
} as const;

/**
 * Every fact the case rests on, for the helper beside the family: the value,
 * how sure we are, and the exact words it came from. Nothing here is guessed.
 */
export function FactsPanel({
  state,
  lang,
  m,
}: {
  state: CaseState;
  lang: UiLanguage;
  m: Messages;
}) {
  const facts = FACT_KEYS.flatMap((key) => {
    const fact = state.facts[key];
    return fact ? [fact] : [];
  });

  return (
    <section aria-labelledby="facts-title" className="flex flex-col gap-3 px-4 py-5">
      <h2 id="facts-title" className="text-2xl font-bold">
        {m.factsTitle}
        <span className="text-ink-soft ml-2 text-lg font-normal">({facts.length})</span>
      </h2>
      {facts.length === 0 ? <p className="text-ink-soft text-lg">{m.factsEmpty}</p> : null}
      <ul className="flex flex-col gap-2">
        {facts.map((fact) => {
          const status = STATUS[fact.status];
          return (
            <li key={fact.key} className="bg-surface border-line rounded-lg border px-3 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-ink-soft text-sm">{factLabel(fact.key, lang)}</p>
                  <p className="text-lg leading-snug font-semibold">
                    {formatFactValue(fact.key, fact.value, lang)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 text-sm font-semibold ${status.cls}`}
                >
                  {m[status.key]}
                </span>
              </div>
              <blockquote className="border-line text-ink mt-1.5 border-l-2 pl-2.5 text-base leading-snug">
                “{fact.sourceQuote}”
              </blockquote>
              <p className="text-ink-soft mt-1 text-sm">
                {m[SOURCE_KEY[fact.source]]} ·{" "}
                {t(lang, "factConfidence", { n: String(Math.round(fact.confidence * 100)) })}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
