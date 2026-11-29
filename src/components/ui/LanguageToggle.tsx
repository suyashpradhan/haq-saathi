"use client";

import type { UiLanguage } from "@/i18n";

const OPTIONS: { lang: UiLanguage; label: string; short: string }[] = [
  { lang: "hi", label: "हिंदी", short: "हि" },
  { lang: "en", label: "English", short: "EN" },
];

export function LanguageToggle({
  value,
  onChange,
  label,
  compact = false,
  spelled = false,
}: {
  value: UiLanguage;
  onChange: (lang: UiLanguage) => void;
  label: string;
  compact?: boolean;
  /** With compact: write the other language's name out in full. */
  spelled?: boolean;
}) {
  if (compact) {
    // One button that switches to the other language, to fit a 360px header.
    const other = OPTIONS.find((o) => o.lang !== value) ?? OPTIONS[0]!;
    return (
      <button
        type="button"
        lang={other.lang}
        aria-label={spelled ? undefined : `${other.short} ${other.label}`}
        onClick={() => onChange(other.lang)}
        className="press border-line bg-surface text-ink hover:bg-canvas min-h-9 min-w-9 rounded-lg border px-2.5 text-sm font-medium"
      >
        {spelled ? other.label : other.short}
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label={label}
      className="bg-surface border-line inline-flex rounded-full border p-1"
    >
      {OPTIONS.map((o) => (
        <button
          key={o.lang}
          type="button"
          lang={o.lang}
          aria-pressed={value === o.lang}
          onClick={() => onChange(o.lang)}
          className={`press min-h-11 rounded-full px-3.5 text-base font-medium ${
            value === o.lang ? "bg-primary text-white" : "text-ink-soft hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
