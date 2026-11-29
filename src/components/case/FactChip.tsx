"use client";

import { useId, useState } from "react";
import type { CaseState } from "@/domain/caseState";
import type { FactKey } from "@/domain/facts";
import type { Messages, UiLanguage } from "@/i18n";
import { formatFactValue } from "@/i18n/factValue";
import { FACT_LABELS } from "@/rules/labels";

const SOURCE_KEY = { user: "saidByUser", witness: "saidByWitness", diary: "saidInDiary" } as const;
const STATUS_KEY = {
  heard: "factHeard",
  confirmed: "factConfirmed",
  conflicting: "factConflicting",
} as const;

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A fact the card rests on. Tap it to see the exact words it came from. */
export function FactChip({
  factKey,
  state,
  lang,
  m,
}: {
  factKey: FactKey;
  state: CaseState;
  lang: UiLanguage;
  m: Messages;
}) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const fact = state.facts[factKey];
  if (!fact) return null;
  const confirmed = fact.status === "confirmed";

  return (
    <li className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((o) => !o)}
        className={`press flex min-h-11 w-full flex-col items-start rounded-2xl border px-4 py-2 text-left ${
          confirmed ? "border-pakka/40 bg-pakka-soft" : "border-line bg-canvas"
        }`}
      >
        <span className="text-ink-soft text-sm">{capitalise(FACT_LABELS[factKey][lang])}</span>
        <span className="text-lg font-semibold">{formatFactValue(factKey, fact.value, lang)}</span>
      </button>
      {open ? (
        <div id={panel} className="animate-rise border-line bg-surface mt-2 rounded-2xl border p-3">
          <p className="text-ink-soft text-sm font-semibold">{m[SOURCE_KEY[fact.source]]}</p>
          <blockquote className="mt-1 text-lg leading-snug">“{fact.sourceQuote}”</blockquote>
          <p className="text-ink-soft mt-1 text-sm">{m[STATUS_KEY[fact.status]]}</p>
        </div>
      ) : null}
    </li>
  );
}
