"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DemoStep } from "@/demo/script";
import { t, type Messages, type UiLanguage } from "@/i18n";
import { startCase } from "../client/startCase";
import { NextIcon, PaperIcon, RestartIcon } from "../ui/icons";
import type { DemoDirector } from "./useDemoDirector";

function stepLabel(step: DemoStep, lang: UiLanguage): string {
  switch (step.kind) {
    case "turn":
      return t(lang, "demoStepTurn", { n: String(step.index + 1) });
    case "witness":
      return t(lang, "demoStepWitness");
    case "diary":
      return t(lang, "demoStepDiary");
    case "papers":
      return t(lang, "demoStepPapers");
  }
}

/**
 * The demo's remote control, for pacing a walkthrough or a video: where the
 * story has got to, an auto play switch, and one "Next" button.
 */
export function DemoBar({
  demo,
  lang,
  m,
  papersHref,
}: {
  demo: DemoDirector;
  lang: UiLanguage;
  m: Messages;
  papersHref: string;
}) {
  const router = useRouter();
  const [restarting, setRestarting] = useState(false);
  const shown = Math.min(demo.stepIndex + 1, demo.total);

  async function restart() {
    setRestarting(true);
    const href = await startCase(true);
    if (href) router.push(href);
    else setRestarting(false);
  }

  return (
    <section
      aria-label={m.demoBadge}
      className="bg-surface border-line flex items-center gap-3 border-t px-4 py-2.5"
    >
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-base leading-tight font-semibold" aria-live="polite">
          {demo.step ? (
            <>
              <span className="text-ink-soft">
                {t(lang, "demoProgress", { n: String(shown), total: String(demo.total) })}
              </span>{" "}
              {stepLabel(demo.step, lang)}
            </>
          ) : (
            m.demoFinished
          )}
        </p>
        <div
          role="progressbar"
          aria-label={m.demoBadge}
          aria-valuemin={0}
          aria-valuemax={demo.total}
          aria-valuenow={demo.stepIndex}
          className="bg-line mt-1.5 h-1.5 overflow-hidden rounded-full"
        >
          <div
            className="bg-primary h-full rounded-full transition-[width] duration-500"
            style={{ width: `${(demo.stepIndex / demo.total) * 100}%` }}
          />
        </div>
      </div>

      {demo.finished ? (
        <>
          <Link
            href={papersHref}
            className="press bg-primary-soft text-primary flex min-h-14 items-center gap-1.5 rounded-2xl px-3 text-base font-bold"
          >
            <PaperIcon className="size-6" />
            <span className="max-[400px]:sr-only">{m.demoOpenPapers}</span>
          </Link>
          <button
            type="button"
            onClick={() => void restart()}
            disabled={restarting}
            className="press bg-primary flex min-h-14 items-center gap-1.5 rounded-2xl px-3 text-base font-bold text-white disabled:opacity-60"
          >
            <RestartIcon className="size-6" />
            {m.demoRestart}
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            role="switch"
            aria-checked={demo.auto}
            onClick={() => demo.setAuto(!demo.auto)}
            className="press flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-sm font-semibold"
          >
            <span
              aria-hidden="true"
              className={`relative inline-flex h-6 w-11 rounded-full transition-colors ${
                demo.auto ? "bg-pakka" : "bg-nahi-soft border-line border"
              }`}
            >
              <span
                className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${
                  demo.auto ? "left-[1.375rem]" : "left-0.5"
                }`}
              />
            </span>
            {m.demoAuto}
          </button>
          <button
            type="button"
            onClick={() => void demo.next()}
            disabled={demo.busy}
            className="press bg-primary flex min-h-14 items-center justify-center gap-1 rounded-2xl px-3.5 text-lg font-bold text-white disabled:opacity-60"
          >
            {m.demoNextButton}
            <NextIcon className="size-6" />
          </button>
        </>
      )}
    </section>
  );
}
