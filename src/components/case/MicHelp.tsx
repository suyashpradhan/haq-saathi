"use client";

import type { Messages } from "@/i18n";
import { CloseIcon, KeyboardIcon, MicIcon } from "../ui/icons";

export type MicProblem = "denied" | "unsupported";

/**
 * When the mic is blocked, a short picture-free explainer of how to allow it,
 * with typing one tap away. Shown instead of a notice that vanishes.
 */
export function MicHelp({
  problem,
  m,
  onRetry,
  onType,
  onClose,
}: {
  problem: MicProblem;
  m: Messages;
  onRetry: () => void;
  onType: (() => void) | null;
  onClose: () => void;
}) {
  const denied = problem === "denied";
  return (
    <section
      role="alert"
      aria-labelledby="mic-help-title"
      className="animate-rise bg-surface rounded-card shadow-card border-maybe/40 border p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="mic-help-title" className="flex items-center gap-2 text-xl font-bold">
          <span className="bg-maybe-soft text-maybe flex size-10 shrink-0 items-center justify-center rounded-full">
            <MicIcon className="size-6" />
          </span>
          {denied ? m.micHelpTitle : m.micHelpUnsupportedTitle}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={m.close}
          className="press bg-nahi-soft flex size-11 shrink-0 items-center justify-center rounded-full"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>
      <p className="mt-2 text-lg leading-snug">
        {denied ? m.micHelpSteps : m.micHelpUnsupportedSteps}
      </p>
      <div className={`mt-3 grid gap-2 ${onType && denied ? "grid-cols-2" : "grid-cols-1"}`}>
        {onType ? (
          <button
            type="button"
            onClick={onType}
            className="press bg-primary flex min-h-14 items-center justify-center gap-2 rounded-2xl px-3 text-lg font-bold text-white"
          >
            <KeyboardIcon className="size-6" />
            {m.typeInstead}
          </button>
        ) : null}
        {denied ? (
          <button
            type="button"
            onClick={onRetry}
            className="press bg-nahi-soft flex min-h-14 items-center justify-center rounded-2xl px-3 text-lg font-semibold"
          >
            {m.micHelpTry}
          </button>
        ) : null}
      </div>
    </section>
  );
}
