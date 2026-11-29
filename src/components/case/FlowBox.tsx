"use client";

import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from "react";
import type { Messages } from "@/i18n";

/** How long the words must sit still before they send themselves. */
export const FLOW_SEND_MS = 2_000;

/**
 * Wispr Flow (and phone dictation keyboards) put a whole phrase in at once, as a
 * paste or one multi-character insert. Typing by hand adds one key at a time.
 */
export function arrivedInBulk(inputType: string | undefined, data: string | null, added: number) {
  if (inputType === "insertFromPaste" || inputType === "insertReplacementText") return true;
  if (inputType === "insertText" && (data?.length ?? 0) > 2) return true;
  return inputType === undefined && added > 2;
}

/**
 * The main way to speak on a laptop: a box that Wispr Flow types into. Words
 * that arrive in one go (dictation) send by themselves once they have been
 * still for two seconds; words typed by hand wait for Enter.
 */
export function FlowBox({
  id,
  m,
  busy,
  inputRef,
  autoFocus = false,
  onSend,
}: {
  id: string;
  m: Messages;
  /** A reply is on its way: hold the next message until it lands. */
  busy: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  autoFocus?: boolean;
  onSend: (text: string, mode: "flow" | "text") => void;
}) {
  const [text, setText] = useState("");
  const [counting, setCounting] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const latest = useRef({ text: "", dictated: false, busy });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    latest.current.busy = busy;
  }, [busy]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setCounting(false);
    setWaiting(false);
  };

  // Sends what is in the box; while a reply is still on its way, waits for it.
  const send = () => {
    stopTimer();
    const { text: value, dictated, busy: replying } = latest.current;
    const clean = value.trim();
    if (!clean) return;
    if (replying) {
      setWaiting(true);
      timer.current = setTimeout(send, 400);
      return;
    }
    onSend(clean, dictated ? "flow" : "text");
    latest.current = { ...latest.current, text: "", dictated: false };
    setText("");
  };

  const onChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    const ev = e.nativeEvent as InputEvent;
    const bulk = arrivedInBulk(ev.inputType, ev.data ?? null, next.length - text.length);
    latest.current = { ...latest.current, text: next, dictated: latest.current.dictated || bulk };
    setText(next);
    stopTimer();
    if (!bulk || !next.trim()) return;
    setCounting(true);
    timer.current = setTimeout(send, FLOW_SEND_MS);
  };

  const status = waiting ? m.flowWaiting : counting ? m.flowSending : "";

  return (
    <form
      className="bg-surface border-line focus-within:border-primary focus-within:ring-primary/15 rounded-xl border px-3 pt-2.5 pb-2 shadow-sm focus-within:ring-4"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label
        htmlFor={id}
        className="text-primary flex items-center gap-1.5 text-xs font-semibold"
      >
        <span aria-hidden="true" className="bg-primary inline-block size-1.5 rounded-full" />
        {m.flowLabel}
      </label>
      <textarea
        ref={inputRef}
        id={id}
        autoFocus={autoFocus}
        value={text}
        onChange={onChange}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
          if (e.key === "Escape") stopTimer();
        }}
        rows={2}
        maxLength={2000}
        placeholder={m.flowPlaceholder}
        aria-describedby={`${id}-hint`}
        className="placeholder:text-ink-soft/80 mt-1 w-full resize-none bg-transparent text-[0.9375rem] leading-snug outline-none focus-visible:outline-none"
      />
      {counting ? (
        <div aria-hidden="true" className="bg-primary-soft h-1 overflow-hidden rounded-full">
          <div
            className="bg-primary h-full rounded-full"
            style={{ animation: `flow-fill ${FLOW_SEND_MS}ms linear both` }}
          />
        </div>
      ) : null}
      <div className="mt-1 flex items-center justify-between gap-3">
        <p id={`${id}-hint`} role="status" aria-live="polite" className="text-ink-soft text-xs">
          {status || m.flowHint}
        </p>
        <div className="flex shrink-0 gap-2">
          {counting ? (
            <button
              type="button"
              onClick={stopTimer}
              className="press bg-nahi-soft min-h-9 rounded-lg px-3 text-sm font-medium"
            >
              {m.flowWait}
            </button>
          ) : null}
          <button
            type="submit"
            disabled={!text.trim()}
            className="press bg-primary hover:bg-primary-strong min-h-9 rounded-lg px-3.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {m.send}
          </button>
        </div>
      </div>
    </form>
  );
}
