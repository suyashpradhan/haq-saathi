"use client";

import type { CaseState } from "@/domain/caseState";
import type { Messages, UiLanguage } from "@/i18n";
import { t } from "@/i18n";
import { formatInr } from "@/rules/money";
import type { EntitlementStatus, Evaluation, ScriptId } from "@/rules/types";
import { activeScriptIds, SCRIPT_ENTITLEMENT } from "@/scripts";
import { StatusBadge } from "../ui/StatusBadge";
import { EntitlementCard } from "./EntitlementCard";

const GROUPS: EntitlementStatus[] = ["pakka", "ho_sakta_hai", "lagu_nahi"];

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

  return (
    <div className="flex flex-col gap-6 px-4 py-5">
      <section
        aria-labelledby="haq-total"
        className="bg-primary rounded-card shadow-card p-5 text-white"
      >
        <h2 id="haq-total" className="text-lg font-medium text-white/90">
          {m.haqTotalLabel}
        </h2>
        <p className="mt-1 text-[2rem] leading-tight font-bold">
          {t(lang, "haqTotalAmount", { amount: formatInr(evaluation.totalMaxAmount) })}
        </p>
        <p className="mt-2 text-base leading-snug text-white/90">{m.haqTotalNote}</p>
      </section>

      {!knowsAnything ? <p className="text-ink-soft text-lg">{m.haqEmpty}</p> : null}

      {GROUPS.map((status) => {
        const items = evaluation.entitlements.filter((e) => e.status === status);
        if (items.length === 0) return null;
        return (
          <section
            key={status}
            aria-label={
              m[
                status === "pakka"
                  ? "statusPakka"
                  : status === "ho_sakta_hai"
                    ? "statusMaybe"
                    : "statusNahi"
              ]
            }
          >
            <h2 className="mb-3 flex items-center gap-2">
              <StatusBadge status={status} m={m} />
              <span className="text-ink-soft text-base">({items.length})</span>
            </h2>
            <div className="flex flex-col gap-4">
              {items.map((e) => (
                <EntitlementCard
                  key={e.id}
                  e={e}
                  state={state}
                  scripts={scripts.filter((s) => SCRIPT_ENTITLEMENT[s] === e.id)}
                  lang={lang}
                  m={m}
                  onOpenScript={onOpenScript}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
