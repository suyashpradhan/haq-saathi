type MicButtonProps = {
  label: string;
  hint: string;
  disabled?: boolean;
  disabledReason?: string;
};

/** The one primary action: a giant round mic (CLAUDE.md section 9, at least 120px). */
export function MicButton({ label, hint, disabled = false, disabledReason }: MicButtonProps) {
  return (
    <div className="flex flex-col items-center gap-5">
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-describedby={disabledReason ? "mic-disabled-reason" : undefined}
        className="bg-primary text-surface shadow-card enabled:hover:bg-primary-strong flex size-40 items-center justify-center rounded-full transition-transform duration-150 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-90"
      >
        <MicIcon />
      </button>
      <div className="text-center">
        <p className="text-[1.75rem] leading-tight font-semibold">{label}</p>
        <p className="text-ink-soft mt-1 text-lg">{hint}</p>
        {disabledReason ? (
          <p id="mic-disabled-reason" className="text-ink-soft mt-3 text-base">
            {disabledReason}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
      <path d="M12 17.5V21" />
    </svg>
  );
}
