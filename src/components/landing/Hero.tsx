"use client";

import type { Messages, UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { ENTITLEMENTS } from "@/rules/entitlements";
import { HEADLINE } from "@/rules/overview";
import type { EntitlementStatus } from "@/rules/types";
import { ClockIcon, PlayIcon } from "../ui/icons";
import { StatusBadge } from "../ui/StatusBadge";
import type { Start } from "./useStart";

const EXAMPLE: { id: keyof typeof ENTITLEMENTS; amount: string; status: EntitlementStatus }[] = [
  { id: "pm_rahat", amount: HEADLINE.freeTreatment, status: "pakka" },
  { id: "hit_and_run", amount: HEADLINE.hitAndRunGrievous, status: "ho_sakta_hai" },
  { id: "cpa_owner_driver", amount: HEADLINE.ownerDriverCover, status: "ho_sakta_hai" },
];

export function Hero({ lang, m, start }: { lang: UiLanguage; m: Messages; start: Start }) {
  const h = landing.hero;
  return (
    <section id="top" className="bg-primary-strong text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-20">
        <div>
          <p className="text-base font-semibold tracking-wide text-white uppercase">{h.eyebrow[lang]}</p>
          <h1 className="mt-3 text-[2.1rem] leading-tight font-bold lg:text-[2.6rem]">{h.title[lang]}</h1>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed text-white">{h.body[lang]}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void start.open(false)}
              disabled={start.busy !== null}
              className="press text-primary-strong min-h-14 rounded-lg bg-white px-6 text-lg font-bold disabled:opacity-70"
            >
              {start.busy === "case" ? landing.starting[lang] : landing.start[lang]}
            </button>
            <button
              type="button"
              onClick={() => void start.open(true)}
              disabled={start.busy !== null}
              className="press inline-flex min-h-14 items-center gap-2 rounded-lg border-2 border-white px-6 text-lg font-bold text-white disabled:opacity-70"
            >
              <PlayIcon className="size-5" />
              {start.busy === "demo" ? landing.starting[lang] : landing.demo[lang]}
            </button>
          </div>
          <p className="mt-3 text-base text-white">{h.demoNote[lang]}</p>
          <p role="status" aria-live="polite" className="mt-2 font-semibold text-white empty:hidden">
            {start.failed ? landing.startFailed[lang] : ""}
          </p>
        </div>

        <figure className="bg-surface text-ink self-center rounded-xl p-5 shadow-2xl">
          <figcaption>
            <p className="text-primary text-sm font-bold tracking-wide uppercase">{h.exampleTitle[lang]}</p>
            <p className="mt-1 text-lg leading-snug">{h.exampleStory[lang]}</p>
          </figcaption>
          <ul className="border-line mt-4 divide-y divide-[var(--color-line)] border-y">
            {EXAMPLE.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{ENTITLEMENTS[row.id].plainName[lang]}</p>
                  <p className="text-primary text-lg font-bold tabular-nums">{row.amount}</p>
                </div>
                <StatusBadge status={row.status} m={m} />
              </li>
            ))}
          </ul>
          <p className="bg-urgent-soft text-urgent mt-4 flex items-start gap-2 rounded-lg px-3 py-2.5 font-semibold">
            <ClockIcon className="mt-0.5 size-5 shrink-0" />
            {h.exampleUrgent[lang]}
          </p>
        </figure>
      </div>
    </section>
  );
}
