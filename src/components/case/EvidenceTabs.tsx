"use client";

import type { CaseState } from "@/domain/caseState";
import type { Messages, UiLanguage } from "@/i18n";
import { formatIstDateTime } from "@/i18n/format";
import type { ReactNode } from "react";
import { PaperIcon, WitnessIcon } from "../ui/icons";

function Empty({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="bg-surface rounded-card shadow-card flex flex-col items-center gap-3 p-8 text-center">
      <span className="bg-primary-soft text-primary flex size-16 items-center justify-center rounded-full">
        {icon}
      </span>
      <p className="text-xl font-semibold">{title}</p>
      <p className="text-ink-soft text-lg">{body}</p>
    </div>
  );
}

/** Gawah: what bystanders said. Recording itself arrives in milestone 4. */
export function GawahTab({ state, lang, m }: { state: CaseState; lang: UiLanguage; m: Messages }) {
  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <h2 className="text-2xl font-bold">{m.gawahTitle}</h2>
      {state.witnesses.length === 0 ? (
        <Empty icon={<WitnessIcon className="size-8" />} title={m.gawahEmpty} body={m.gawahSoon} />
      ) : (
        state.witnesses.map((w) => {
          const chips = [
            w.vehicle.colour,
            w.vehicle.type,
            w.vehicle.numberPartial,
            w.vehicle.direction,
          ].filter((v): v is string => Boolean(v));
          return (
            <article key={w.witnessId} className="bg-surface rounded-card shadow-card p-5">
              <p className="text-ink-soft text-base">
                {formatIstDateTime(w.recordedAt, lang)} · {w.durationSec}s
                {w.witnessDetails.role ? ` · ${w.witnessDetails.role}` : ""}
              </p>
              <p
                className="mt-2 text-lg leading-relaxed"
                lang={w.language === "kn" ? "kn" : undefined}
              >
                {w.transcript}
              </p>
              {w.translationEn ? (
                <p className="text-ink-soft mt-2 text-lg leading-relaxed" lang="en">
                  <span className="font-semibold">{m.inEnglish}: </span>
                  {w.translationEn}
                </p>
              ) : null}
              {chips.length > 0 ? (
                <ul aria-label={m.gawahVehicle} className="mt-3 flex flex-wrap gap-2">
                  {chips.map((c) => (
                    <li
                      key={c}
                      className="bg-primary-soft text-primary rounded-full px-3 py-1 text-base font-semibold"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="text-ink-soft mt-3 text-sm break-all">
                {m.gawahHash}: <span className="font-mono">{w.sha256.slice(0, 16)}…</span>
              </p>
            </article>
          );
        })
      )}
    </div>
  );
}

/** Kagaz: the diary so far. The spoken diary and claim pack arrive in milestone 4. */
export function KagazTab({ state, lang, m }: { state: CaseState; lang: UiLanguage; m: Messages }) {
  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <h2 className="text-2xl font-bold">{m.kagazTitle}</h2>
      {state.diary.length === 0 ? (
        <Empty icon={<PaperIcon className="size-8" />} title={m.kagazEmpty} body={m.kagazSoon} />
      ) : (
        <ol className="border-line ml-3 space-y-5 border-l-2 pl-5">
          {state.diary.map((d) => (
            <li key={d.entryId} className="relative">
              <span
                aria-hidden="true"
                className="bg-primary absolute top-2 -left-[1.95rem] size-3.5 rounded-full"
              />
              <p className="text-ink-soft text-base">{formatIstDateTime(d.at, lang)}</p>
              <p className="mt-1 text-lg leading-relaxed">{d.text}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
