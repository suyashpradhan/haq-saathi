"use client";

import type { Language } from "@/domain/language";
import type { Messages, UiLanguage } from "@/i18n";
import { t } from "@/i18n";
import { timeLeftText } from "@/reply/templates";
import type { Clock, UrgentAction } from "@/rules/types";
import { ClockIcon } from "../ui/icons";
import { SpeakButton } from "../ui/SpeakButton";

type UrgentCardProps = {
  /** "bar": the slim version pinned to the top once the full card scrolls away. */
  variant?: "full" | "bar";
  action: UrgentAction;
  clock: Clock | undefined;
  nowMs: number;
  lang: UiLanguage;
  m: Messages;
  onSpeakForMe: () => void;
  onRecordWitness: () => void;
};

/** "Abhi sabse zaroori": always on top, one countdown, one button. */
export function UrgentCard({
  variant = "full",
  action,
  clock,
  nowMs,
  lang,
  m,
  onSpeakForMe,
  onRecordWitness,
}: UrgentCardProps) {
  const msLeft = clock ? Date.parse(clock.deadline) - nowMs : null;
  const left = msLeft === null ? null : timeLeftText(msLeft, lang as Language);
  const critical = msLeft !== null && (msLeft <= 0 || clock?.severity === "critical");
  const text = action.text[lang];
  const countdown = clock
    ? `${clock.label[lang]}: ${left ? t(lang, "timeLeft", { time: left }) : m.clockExpired}`
    : null;

  const cta = action.scriptId
    ? { label: m.speakForMe, onClick: onSpeakForMe }
    : action.id === "record_witness"
      ? { label: m.recordWitnessCta, onClick: onRecordWitness }
      : null;
  const ctaTone = critical ? "text-urgent-strong" : "text-urgent";

  if (variant === "bar") {
    return (
      <div
        className={`animate-rise shadow-card flex items-center gap-3 rounded-2xl px-4 py-2.5 text-white ${critical ? "bg-urgent-strong" : "bg-urgent"}`}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">
            {countdown ? (
              <>
                <ClockIcon className="mr-1 inline size-4 align-[-2px]" />
                {countdown}
              </>
            ) : (
              m.urgentTitle
            )}
          </p>
          <p className="line-clamp-2 text-base leading-snug font-semibold">{text}</p>
        </div>
        {cta ? (
          <button
            type="button"
            onClick={cta.onClick}
            className={`press min-h-14 shrink-0 rounded-xl bg-white px-4 text-lg font-bold ${ctaTone}`}
          >
            {cta.label}
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <section
      aria-labelledby="urgent-title"
      className={`animate-rise rounded-card shadow-card p-4 text-white ${critical ? "bg-urgent-strong" : "bg-urgent"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="urgent-title"
            className="text-base font-semibold tracking-wide text-white uppercase"
          >
            {m.urgentTitle}
          </h2>
          {countdown ? (
            <p className="mt-1.5 inline-flex items-start gap-1.5 rounded-xl bg-black/20 px-3 py-1.5 text-base leading-snug font-semibold">
              <ClockIcon className="mt-0.5 size-5 shrink-0" />
              <span aria-live="polite">{countdown}</span>
            </p>
          ) : null}
        </div>
        <SpeakButton
          id={`urgent:${action.id}`}
          text={countdown ? `${text} ${countdown}` : text}
          language={lang}
          label={m.listen}
          stopLabel={m.stop}
          tone="onDark"
        />
      </div>
      <p className="mt-2 text-lg leading-snug font-semibold">{text}</p>
      {cta ? (
        <button
          type="button"
          onClick={cta.onClick}
          className={`press mt-3 min-h-14 w-full rounded-2xl bg-white px-5 text-xl font-bold ${ctaTone}`}
        >
          {cta.label}
        </button>
      ) : null}
    </section>
  );
}
