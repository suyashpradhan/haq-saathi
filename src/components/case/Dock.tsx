"use client";

import { useState } from "react";
import type { RefObject } from "react";
import type { Messages } from "@/i18n";
import { MicButton, type MicState } from "../MicButton";
import { KeyboardIcon } from "../ui/icons";
import { Elapsed, Waveform } from "../voice/Waveform";
import type { Notice } from "./useCaseSession";

type DockProps = {
  m: Messages;
  micState: MicState;
  isDemo: boolean;
  startedAt: number | null;
  liveText: string;
  analyser: RefObject<AnalyserNode | null>;
  notice: Notice | null;
  typing: boolean;
  setTyping: (open: boolean) => void;
  onMic: () => void;
  onType: (text: string) => void;
};

/** The mic, docked at the bottom centre and always in reach, with typing as a quiet fallback. */
export function Dock(p: DockProps) {
  const { m, micState } = p;
  const [draft, setDraft] = useState("");
  const listening = micState === "listening";
  const label = p.isDemo ? m.demoNext : listening ? m.micStop : m.micLabel;

  return (
    <div className="bg-canvas shadow-dock relative px-4 pt-3 pb-3">
      <p role="status" aria-live="polite" className="sr-only">
        {listening ? m.listening : micState === "thinking" ? m.thinking : ""}
      </p>

      {listening ? (
        <div className="animate-rise bg-surface rounded-card shadow-card mb-3 p-4 text-center">
          <div className="flex items-center justify-between">
            <p className="text-primary text-lg font-semibold">{m.listening}</p>
            {p.startedAt ? <Elapsed since={p.startedAt} /> : null}
          </div>
          <Waveform analyser={p.analyser} />
          {p.liveText ? <p className="mt-2 text-left text-lg leading-snug">{p.liveText}</p> : null}
          <p className="text-ink-soft mt-2 text-base">{m.tapWhenDone}</p>
        </div>
      ) : null}

      {p.notice ? (
        <p
          key={p.notice.id}
          role="alert"
          className="animate-rise bg-maybe-soft text-ink mb-3 rounded-2xl px-4 py-3 text-lg leading-snug"
        >
          {m[p.notice.key]}
        </p>
      ) : null}

      {p.typing && !p.isDemo ? (
        <form
          className="animate-rise bg-surface rounded-card shadow-card mb-3 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            const text = draft.trim();
            if (!text) return;
            p.onType(text);
            setDraft("");
            p.setTyping(false);
          }}
        >
          <label htmlFor="type-box" className="sr-only">
            {m.typeInstead}
          </label>
          <textarea
            id="type-box"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder={m.typePlaceholder}
            autoFocus
            className="border-line focus:border-primary w-full resize-none rounded-2xl border p-3 text-lg outline-none"
          />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => p.setTyping(false)}
              className="press bg-nahi-soft min-h-14 rounded-2xl text-lg font-semibold"
            >
              {m.cancel}
            </button>
            <button
              type="submit"
              disabled={!draft.trim() || micState === "thinking"}
              className="press bg-primary min-h-14 rounded-2xl text-lg font-bold text-white disabled:opacity-60"
            >
              {m.send}
            </button>
          </div>
        </form>
      ) : null}

      <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        <span />
        <div className="flex flex-col items-center gap-1">
          <MicButton
            size="dock"
            label={label}
            state={micState}
            variant={p.isDemo ? "play" : "mic"}
            onPress={p.onMic}
          />
          <span aria-hidden="true" className="text-base font-semibold">
            {micState === "thinking" ? m.thinking : label}
          </span>
        </div>
        <div className="flex justify-end">
          {!p.isDemo && !listening ? (
            <button
              type="button"
              onClick={() => p.setTyping(!p.typing)}
              aria-expanded={p.typing}
              className="press text-ink-soft hover:text-ink flex min-h-14 flex-col items-center justify-center rounded-2xl px-2 text-sm"
            >
              <KeyboardIcon className="size-7" />
              {m.typeInstead}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
