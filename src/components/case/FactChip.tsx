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
        className={`press flex min-h-9 w-full flex-col items-start rounded-lg border px-3 py-1.5 text-left ${
          confirmed ? "border-pakka/40 bg-pakka-soft" : "border-line bg-surface"
        }`}
      >
        <span className="text-ink-soft text-xs">{capitalise(FACT_LABELS[factKey][lang])}</span>
        <span className="font-semibold">{formatFactValue(factKey, fact.value, lang)}</span>
      </button>
      {open ? (
        <div id={panel} className="animate-rise border-line bg-surface mt-1.5 rounded-lg border p-2.5">
          <p className="text-ink-soft text-xs font-semibold">{m[SOURCE_KEY[fact.source]]}</p>
          <blockquote className="mt-1 leading-snug">“{fact.sourceQuote}”</blockquote>
          <p className="text-ink-soft mt-1 text-xs">{m[STATUS_KEY[fact.status]]}</p>
        </div>
      ) : null}
    </li>
  );
}
