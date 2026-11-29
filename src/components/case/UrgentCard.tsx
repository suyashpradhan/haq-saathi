"use client";

import type { Language } from "@/domain/language";
import type { Messages, UiLanguage } from "@/i18n";
import { t } from "@/i18n";
import { timeLeftText } from "@/reply/templates";
import type { Clock, UrgentAction } from "@/rules/types";
import { ClockIcon } from "../ui/icons";

type UrgentCardProps = {
  /** "bar": the slim version pinned to the top on a phone once the full card scrolls away. */
  variant?: "full" | "bar";
  action: UrgentAction;
  clock: Clock | undefined;
  nowMs: number;
  lang: UiLanguage;
  m: Messages;
  onSpeakForMe: () => void;
};

/** "Do this now": always on top, one countdown, one button. */
export function UrgentCard({
  variant = "full",
  action,
  clock,
  nowMs,
  lang,
  m,
  onSpeakForMe,
}: UrgentCardProps) {
  const msLeft = clock ? Date.parse(clock.deadline) - nowMs : null;
  const left = msLeft === null ? null : timeLeftText(msLeft, lang as Language);
  const critical = msLeft !== null && (msLeft <= 0 || clock?.severity === "critical");
  const text = action.text[lang];
  const countdown = clock
    ? `${clock.label[lang]}: ${left ? t(lang, "timeLeft", { time: left }) : m.clockExpired}`
    : null;

  const cta = action.scriptId ? (
    <button
      type="button"
      onClick={onSpeakForMe}
      className={`press min-h-12 shrink-0 rounded-lg px-4 text-sm font-semibold text-white lg:min-h-10 ${
        critical ? "bg-urgent-strong" : "bg-urgent hover:bg-urgent-strong"
      }`}
    >
      {m.speakForMe}
    </button>
  ) : null;

  if (variant === "bar") {
    return (
      <div className="animate-rise border-urgent/30 bg-surface shadow-card flex items-center gap-3 rounded-xl border border-l-4 border-l-urgent px-3 py-2">
        <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug font-semibold">{text}</p>
        {cta}
      </div>
    );
  }

  return (
    <section
      aria-labelledby="urgent-title"
      className="animate-rise border-urgent/30 bg-surface shadow-card rounded-xl border border-l-4 border-l-urgent p-4"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2
          id="urgent-title"
          className="text-urgent text-xs font-semibold tracking-wide uppercase"
        >
          {m.urgentTitle}
        </h2>
        {countdown ? (
          <p
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ${
              critical ? "bg-urgent text-white" : "bg-urgent-soft text-urgent-strong"
            }`}
          >
            <ClockIcon className="size-3.5 shrink-0" />
            <span aria-live="polite">{countdown}</span>
          </p>
        ) : null}
      </div>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="flex-1 text-base leading-snug font-semibold">{text}</p>
        {cta}
      </div>
    </section>
  );
}
