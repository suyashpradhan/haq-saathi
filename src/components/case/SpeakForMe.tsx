"use client";

import { useEffect, useRef } from "react";
import type { Messages, UiLanguage } from "@/i18n";
import type { Script } from "@/scripts";
import { CloseIcon, PlayIcon, StopIcon } from "../ui/icons";
import { useSpeaker } from "../voice/Speaker";

/** Full screen, huge text, one loud play button: hold the phone up to the desk. */
export function SpeakForMe({
  script,
  lang,
  m,
  onClose,
}: {
  script: Script;
  lang: UiLanguage;
  m: Messages;
  onClose: () => void;
}) {
  const speaker = useSpeaker();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const key = `script:${script.id}`;
  const playing = speaker.playingKey === key;
  const text = script.lines.join(" ");
  const { stop } = speaker;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      stop();
      opener?.focus();
    };
  }, [onClose, stop]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="script-title"
      className="animate-rise fixed inset-0 z-50 flex justify-center bg-white"
    >
      <div className="flex h-dvh w-full max-w-[480px] flex-col">
        <header className="flex items-center justify-between gap-3 px-5 pt-4">
          <h2 id="script-title" className="text-ink-soft text-lg font-semibold">
            {m.speakForMe} · {script.title[lang]}
          </h2>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label={m.close}
            className="press bg-nahi-soft text-ink flex size-14 shrink-0 items-center justify-center rounded-full"
          >
            <CloseIcon className="size-7" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 pt-4 pb-6">
          <div className="space-y-4 text-[2rem] leading-snug font-semibold text-black">
            {script.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          {script.language !== "en" ? (
            <section
              aria-labelledby="script-en"
              lang="en"
              className="border-line mt-8 border-t pt-5"
            >
              <h3 id="script-en" className="text-ink-soft text-base font-semibold">
                {m.forTheDesk}
              </h3>
              <div className="mt-2 space-y-2 text-[1.375rem] leading-snug text-black">
                {script.english.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="border-line border-t bg-white px-5 py-4">
          <button
            type="button"
            onClick={() =>
              playing ? speaker.stop() : speaker.play(key, { text, language: script.language })
            }
            aria-pressed={playing}
            className="press bg-primary flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl text-2xl font-bold text-white"
          >
            {playing ? <StopIcon className="size-8" /> : <PlayIcon className="size-8" />}
            {playing ? m.stop : m.sunaiye}
          </button>
        </div>
      </div>
    </div>
  );
}
