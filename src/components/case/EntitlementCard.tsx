"use client";

import { useState } from "react";
import type { CaseState } from "@/domain/caseState";
import type { Messages, UiLanguage } from "@/i18n";
import { t } from "@/i18n";
import { formatDate } from "@/i18n/format";
import { NALSA_NUMBER } from "@/rules/entitlements";
import type { EntitlementResult, ScriptId } from "@/rules/types";
import { SCRIPT_TITLES } from "@/scripts";
import { ChevronIcon, ClockIcon, LinkIcon, PhoneIcon } from "../ui/icons";
import { SpeakButton } from "../ui/SpeakButton";
import { StatusBadge } from "../ui/StatusBadge";
import { FactChip } from "./FactChip";

type EntitlementCardProps = {
  e: EntitlementResult;
  state: CaseState;
  scripts: ScriptId[];
  lang: UiLanguage;
  m: Messages;
  onOpenScript: (id: ScriptId) => void;
};

function Documents({ items, m, id }: { items: string[]; m: Messages; id: string }) {
  const [done, setDone] = useState<Set<number>>(() => new Set());
  if (items.length === 0) return null;
  return (
    <fieldset className="mt-4">
      <legend className="text-base font-semibold">{m.documents}</legend>
      <ul className="mt-2 space-y-2">
        {items.map((doc, i) => (
          <li key={doc}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-lg">
              <input
                type="checkbox"
                id={`${id}-doc-${i}`}
                checked={done.has(i)}
                onChange={() =>
                  setDone((prev) => {
                    const next = new Set(prev);
                    if (!next.delete(i)) next.add(i);
                    return next;
                  })
                }
                className="accent-pakka size-6 shrink-0"
              />
              <span className={done.has(i) ? "text-ink-soft line-through" : ""}>{doc}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

/** One entitlement: plain name and amount first, legal name second, always with its source. */
export function EntitlementCard({
  e,
  state,
  scripts,
  lang,
  m,
  onOpenScript,
}: EntitlementCardProps) {
  const ruledOut = e.status === "lagu_nahi";
  const spoken = [e.plainName[lang], e.amountText[lang], e.reason[lang], e.whatWouldConfirm?.[lang]]
    .filter(Boolean)
    .join(". ");
  const facts = e.factsUsed.filter((k) => state.facts[k]);

  return (
    <details className="bg-surface rounded-card shadow-card group">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <h3 id={`ent-${e.id}`} className="text-xl leading-tight font-bold">
            {e.plainName[lang]}
          </h3>
          <p
            className={`mt-0.5 text-lg font-semibold ${ruledOut ? "text-ink-soft" : "text-primary"}`}
          >
            {e.amountText[lang]}
          </p>
          <div className="mt-2">
            <StatusBadge status={e.status} m={m} />
          </div>
        </div>
        <ChevronIcon className="text-ink-soft size-6 shrink-0 transition-transform group-open:rotate-180" />
      </summary>

      <div className="border-line border-t px-4 pt-3 pb-4">
        <div className="flex items-start justify-between gap-3">
          <p className="text-ink-soft text-base">{e.legalName}</p>
          <SpeakButton
            id={`ent:${e.id}`}
            text={spoken}
            language={lang}
            label={m.listen}
            stopLabel={m.stop}
          />
        </div>

        <p className="mt-2 text-lg leading-snug">{e.reason[lang]}</p>
        {e.whatWouldConfirm ? (
          <p className="bg-maybe-soft mt-3 rounded-2xl px-4 py-3 text-lg leading-snug">
            <span className="font-semibold">{m.toConfirm}</span> {e.whatWouldConfirm[lang]}
          </p>
        ) : null}

        {!ruledOut ? (
          <>
            {e.deadlineText ? (
              <p className="bg-canvas mt-3 flex items-start gap-2 rounded-2xl px-4 py-3 text-base leading-snug">
                <ClockIcon className="text-maybe mt-0.5 size-5 shrink-0" />
                <span>{e.deadlineText[lang]}</span>
              </p>
            ) : null}
            <p className="mt-3 text-lg">
              <span className="font-semibold">{m.office}</span> {e.office[lang]}
            </p>
            <Documents items={e.documents.map((d) => d[lang])} m={m} id={e.id} />
          </>
        ) : null}

        {facts.length > 0 ? (
          <div className="mt-4">
            <p className="text-base font-semibold">{m.basedOn}</p>
            <ul className="mt-2 flex flex-col gap-2">
              {facts.map((k) => (
                <FactChip key={k} factKey={k} state={state} lang={lang} m={m} />
              ))}
            </ul>
          </div>
        ) : null}

        {e.verifyWithLegalAid ? (
          <p className="bg-primary-soft text-primary mt-4 inline-block rounded-full px-3 py-1 text-base font-semibold">
            {m.verifyLegalAid}
          </p>
        ) : null}

        {!ruledOut && scripts.length > 0 ? (
          <div className="mt-4 flex flex-col gap-2">
            {scripts.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onOpenScript(id)}
                className="press bg-primary min-h-14 rounded-2xl px-4 text-left text-lg font-bold text-white"
              >
                {m.speakForMe}{" "}
                <span className="font-normal text-white/85">· {SCRIPT_TITLES[id][lang]}</span>
              </button>
            ))}
          </div>
        ) : null}

        <footer className="border-line mt-4 border-t pt-3 text-base leading-snug">
          <p className="text-ink-soft">
            {m.source}{" "}
            {e.source.url ? (
              <a
                href={e.source.url}
                target="_blank"
                rel="noreferrer"
                className="text-primary inline-flex items-center gap-1 underline underline-offset-2"
              >
                {e.source.title}
                <LinkIcon className="size-4 shrink-0" />
              </a>
            ) : (
              e.source.title
            )}{" "}
            ({t(lang, "checkedOn", { date: formatDate(e.lastVerified, lang) })})
          </p>
          <p className="text-ink-soft mt-2">
            {m.disclaimer}{" "}
            <a
              href={`tel:${NALSA_NUMBER}`}
              className="text-primary inline-flex items-center gap-1 font-semibold"
            >
              <PhoneIcon className="size-4" />
              {NALSA_NUMBER}
            </a>
          </p>
        </footer>
      </div>
    </details>
  );
}
