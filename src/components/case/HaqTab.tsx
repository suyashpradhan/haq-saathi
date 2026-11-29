"use client";

import type { CaseState } from "@/domain/caseState";
import type { Messages, UiLanguage } from "@/i18n";
import { t } from "@/i18n";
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
    <div className="flex flex-col gap-4 px-4 py-5">
      <section aria-labelledby="haq-total" className="bg-primary-soft rounded-card px-5 py-4">
        <h2 id="haq-total" className="text-ink-soft text-base font-medium">
          {m.haqTotalLabel}
        </h2>
        <p className="text-primary text-[2rem] leading-tight font-bold">
          {t(lang, "haqTotalAmount", { amount: formatInr(evaluation.totalMaxAmount) })}
        </p>
        <p className="text-ink-soft mt-1 text-base leading-snug">{m.haqTotalNote}</p>
      </section>

      {!knowsAnything ? <p className="text-ink-soft text-lg">{m.haqEmpty}</p> : null}

      <div className="flex flex-col gap-3">{open.map(card)}</div>

      {ruledOut.length > 0 ? (
        <details className="group">
          <summary className="text-ink-soft flex min-h-11 cursor-pointer list-none items-center gap-2 text-base font-semibold [&::-webkit-details-marker]:hidden">
            {t(lang, "notForCase", { n: String(ruledOut.length) })}
            <ChevronIcon className="size-5 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 flex flex-col gap-3">{ruledOut.map(card)}</div>
        </details>
      ) : null}
    </div>
  );
}
