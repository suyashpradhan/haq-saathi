"use client";

import { useEffect, useRef, useState } from "react";
import { t, type Messages, type UiLanguage } from "@/i18n";
import { HELPLINES, NALSA_NUMBER } from "@/rules/entitlements";
import { CloseIcon, HelpIcon, PhoneIcon } from "./icons";

/** Help that is always one tap away: 112, free legal aid, and mental health support. */
export function MadadSheet({
  lang,
  m,
  onClose,
}: {
  lang: UiLanguage;
  m: Messages;
  onClose: () => void;
}) {
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="bg-ink/40 absolute inset-0 cursor-default"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="madad-title"
        className="animate-rise bg-surface relative w-full max-w-[480px] rounded-t-3xl px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="madad-title" className="text-2xl font-bold">
            {m.madadTitle}
          </h2>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label={m.close}
            className="press bg-nahi-soft flex size-12 shrink-0 items-center justify-center rounded-full"
          >
            <CloseIcon className="size-6" />
          </button>
        </div>
        <p className="text-ink-soft mt-1 text-lg">{m.madadIntro}</p>

        <ul className="mt-4 space-y-3">
          {HELPLINES.map((h) => (
            <li key={h.id}>
              <a
                href={`tel:${h.number}`}
                aria-label={`${h.label[lang]}: ${t(lang, "madadCall", { number: h.number })}`}
                className="press border-line flex min-h-16 items-center gap-4 rounded-2xl border px-4 py-3"
              >
                <span className="bg-primary-soft text-primary flex size-12 shrink-0 items-center justify-center rounded-full">
                  <PhoneIcon className="size-6" />
                </span>
                <span className="min-w-0 flex-1 text-lg leading-snug font-semibold">
                  {h.label[lang]}
                </span>
                <span className="text-primary text-xl font-bold tabular-nums">{h.number}</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="bg-maybe-soft mt-4 rounded-2xl px-4 py-3 text-base leading-snug">
          {t(lang, "madadDisclaimer", { number: NALSA_NUMBER })}
        </p>
      </div>
    </div>
  );
}

/** The header's "Madad" button and its sheet. */
export function MadadButton({ lang, m }: { lang: UiLanguage; m: Messages }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="press border-urgent/25 bg-urgent-soft text-urgent hover:border-urgent/50 inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold"
      >
        <HelpIcon className="size-4" />
        {m.madad}
      </button>
      {open ? <MadadSheet lang={lang} m={m} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
