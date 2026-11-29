"use client";

import type { CaseState } from "@/domain/caseState";
import type { Messages, UiLanguage } from "@/i18n";
import { t } from "@/i18n";
import { guide } from "@/i18n/guide";
import { formatInr } from "@/rules/money";
import type { EntitlementStatus, Evaluation, ScriptId } from "@/rules/types";
import { activeScriptIds, SCRIPT_ENTITLEMENT } from "@/scripts";
import { ChevronIcon } from "../ui/icons";
import { EntitlementCard } from "./EntitlementCard";

const RANK: Record<EntitlementStatus, number> = { pakka: 0, ho_sakta_hai: 1, lagu_nahi: 2 };

/** Aapka haq: what the family may be owed, grouped by how sure we are. */
export function HaqTab({
  state,
  evaluation,
  lang,
  m,
  onOpenScript,
}: {
  state: CaseState;
  evaluation: Evaluation;
  lang: UiLanguage;
  m: Messages;
  onOpenScript: (id: ScriptId) => void;
}) {
  const scripts = activeScriptIds(evaluation);
  const knowsAnything = Object.keys(state.facts).length > 0;

  const card = (e: Evaluation["entitlements"][number]) => (
    <EntitlementCard
      key={e.id}
      e={e}
      state={state}
      scripts={scripts.filter((s) => SCRIPT_ENTITLEMENT[s] === e.id)}
      lang={lang}
      m={m}
      onOpenScript={onOpenScript}
    />
  );
  const open = evaluation.entitlements
    .filter((e) => e.status !== "lagu_nahi")
    .sort((x, y) => RANK[x.status] - RANK[y.status]);
  const ruledOut = evaluation.entitlements.filter((e) => e.status === "lagu_nahi");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 id="haq-total" className="text-base font-semibold">
          {guide.owedTitle[lang]}
        </h2>
        <p className="text-sm">
          <span className="text-ink-soft">{m.haqTotalLabel} </span>
          <span className="text-primary font-semibold">
            {t(lang, "haqTotalAmount", { amount: formatInr(evaluation.totalMaxAmount) })}
          </span>
        </p>
      </div>
      <p className="text-ink-soft -mt-1 text-sm">{m.haqTotalNote}</p>

      {!knowsAnything ? <p className="text-ink-soft">{m.haqEmpty}</p> : null}

      <div className="bg-surface border-line divide-line shadow-card divide-y overflow-hidden rounded-xl border">
        {open.map(card)}
      </div>

      {ruledOut.length > 0 ? (
        <details className="group">
          <summary className="text-ink-soft hover:text-ink flex min-h-10 cursor-pointer list-none items-center gap-1.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
            {t(lang, "notForCase", { n: String(ruledOut.length) })}
            <ChevronIcon className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="bg-surface border-line divide-line mt-1 divide-y overflow-hidden rounded-xl border">
            {ruledOut.map(card)}
          </div>
        </details>
      ) : null}
    </div>
  );
}
