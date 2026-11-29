"use client";

import { MicIcon, PlayIcon, StopIcon } from "./ui/icons";

export type MicState = "idle" | "starting" | "listening" | "thinking";

type MicButtonProps = {
  label: string;
  state?: MicState;
  size?: "hero" | "dock";
  /** Demo cases play the next bundled line instead of recording. */
  variant?: "mic" | "play";
  onPress?: () => void;
  disabled?: boolean;
  describedBy?: string;
};

/** The one primary action: a giant round mic (CLAUDE.md section 9, at least 120px). */
export function MicButton({
  label,
  state = "idle",
  size = "hero",
  variant = "mic",
  onPress,
  disabled = false,
  describedBy,
}: MicButtonProps) {
  const listening = state === "listening";
  const busy = state === "thinking" || state === "starting";
  const dims = size === "hero" ? "size-40" : "size-[5.5rem]";
  const icon = size === "hero" ? "size-16" : "size-10";
  return (
    <span className={`relative inline-flex ${dims}`}>
      {listening ? (
        <>
          <span
            aria-hidden="true"
            className="bg-primary/25 animate-mic-ring absolute inset-0 rounded-full"
          />
          <span
            aria-hidden="true"
            className="bg-primary/15 animate-mic-ring absolute inset-0 rounded-full [animation-delay:600ms]"
          />
        </>
      ) : null}
      <button
        type="button"
        onClick={onPress}
        disabled={disabled || state === "thinking"}
        aria-label={label}
        aria-pressed={variant === "mic" ? listening : undefined}
        aria-busy={busy || undefined}
        aria-describedby={describedBy}
        className={`${dims} shadow-mic relative flex items-center justify-center rounded-full text-white transition-[transform,background-color] duration-150 ease-out select-none enabled:active:scale-[0.94] disabled:cursor-default ${
          listening ? "bg-urgent" : "bg-primary enabled:hover:bg-primary-strong"
        } ${busy ? "opacity-90" : ""}`}
      >
        {busy ? (
          <span aria-hidden="true" className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="animate-thinking size-3 rounded-full bg-white"
                style={{ animationDelay: `${i * 160}ms` }}
              />
            ))}
          </span>
        ) : listening ? (
          <StopIcon className={icon} />
        ) : variant === "play" ? (
          <PlayIcon className={icon} />
        ) : (
          <MicIcon className={icon} />
        )}
      </button>
    </span>
  );
}
