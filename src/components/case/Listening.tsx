"use client";

import { useState, type RefObject } from "react";
import type { Messages } from "@/i18n";
import { Elapsed, Waveform } from "../voice/Waveform";
import type { Notice } from "./useCaseSession";

/** While recording: who is listening, a live waveform, the timer, and the words so far. */
export function ListeningPanel(p: {
  title: string;
  hint: string;
  startedAt: number | null;
  liveText: string;
  analyser: RefObject<AnalyserNode | null>;
}) {
  return (
    <div className="animate-rise bg-surface rounded-card shadow-card p-4 text-center">
      <div className="flex items-center justify-between gap-3">
        <p className="text-primary text-left text-lg font-semibold">{p.title}</p>
        {p.startedAt ? <Elapsed since={p.startedAt} /> : null}
      </div>
      <Waveform analyser={p.analyser} />
      {p.liveText ? <p className="mt-2 text-left text-lg leading-snug">{p.liveText}</p> : null}
      <p className="text-ink-soft mt-2 text-base">{p.hint}</p>
    </div>
  );
}

export function NoticeBar({ notice, m }: { notice: Notice | null; m: Messages }) {
  if (!notice) return null;
  return (
    <div
      key={notice.id}
      role="alert"
      className="animate-rise bg-maybe-soft text-ink flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-3"
    >
      <p className="min-w-0 flex-1 text-lg leading-snug">{m[notice.key]}</p>
      {notice.retry ? (
        <button
          type="button"
          onClick={notice.retry}
          className="press bg-primary min-h-12 shrink-0 rounded-xl px-4 text-base font-bold text-white"
        >
          {m.retry}
        </button>
      ) : null}
    </div>
  );
}

/** "Samajh rahe hain...": a calm placeholder while the server works. */
export function WorkingCard({ label }: { label: string }) {
  return (
    <div aria-live="polite" className="bg-surface rounded-card shadow-card animate-rise p-5">
      <p className="text-primary text-lg font-semibold">{label}</p>
      <div aria-hidden="true" className="mt-3 space-y-2">
        <div className="bg-line animate-shimmer h-4 rounded-full" />
        <div className="bg-line animate-shimmer h-4 w-5/6 rounded-full [animation-delay:150ms]" />
        <div className="bg-line animate-shimmer h-4 w-2/3 rounded-full [animation-delay:300ms]" />
      </div>
    </div>
  );
}

/** Typing, the quiet fallback when speaking is not possible. */
export function TypeBox(p: {
  id: string;
  m: Messages;
  placeholder?: string;
  disabled?: boolean;
  onCancel: () => void;
  onSend: (text: string) => void;
}) {
  const { m } = p;
  const [draft, setDraft] = useState("");
  return (
    <form
      className="animate-rise bg-surface rounded-card shadow-card p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const text = draft.trim();
        if (!text) return;
        p.onSend(text);
        setDraft("");
      }}
    >
      <label htmlFor={p.id} className="sr-only">
        {m.typeInstead}
      </label>
      <textarea
        id={p.id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
        maxLength={2000}
        placeholder={p.placeholder ?? m.typePlaceholder}
        autoFocus
        className="border-line focus:border-primary w-full resize-none rounded-2xl border p-3 text-lg outline-none"
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={p.onCancel}
          className="press bg-nahi-soft min-h-14 rounded-2xl text-lg font-semibold"
        >
          {m.cancel}
        </button>
        <button
          type="submit"
          disabled={!draft.trim() || p.disabled}
          className="press bg-primary min-h-14 rounded-2xl text-lg font-bold text-white disabled:opacity-60"
        >
          {m.send}
        </button>
      </div>
    </form>
  );
}
