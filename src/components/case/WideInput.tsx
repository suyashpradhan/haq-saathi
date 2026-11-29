"use client";

import type { RefObject } from "react";
import type { Messages, UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import type { MicState } from "../MicButton";
import { LinkIcon, MicIcon, StopIcon } from "../ui/icons";
import { FlowBox } from "./FlowBox";
import { ListeningPanel, NoticeBar } from "./Listening";
import type { Notice } from "./useCaseSession";

/** The workspace's way to speak: Wispr Flow first, the microphone beside it. */
export function WideInput(p: {
  m: Messages;
  lang: UiLanguage;
  micState: MicState;
  startedAt: number | null;
  liveText: string;
  analyser: RefObject<AnalyserNode | null>;
  notice: Notice | null;
  busy: boolean;
  flowRef: RefObject<HTMLTextAreaElement | null>;
  onMic: () => void;
  onSend: (text: string, mode: "flow" | "text") => void;
}) {
  const { m } = p;
  const listening = p.micState === "listening";
  return (
    <div className="flex flex-col gap-2">
      {listening ? (
        <ListeningPanel
          title={m.listening}
          hint={m.tapWhenDone}
          startedAt={p.startedAt}
          liveText={p.liveText}
          analyser={p.analyser}
        />
      ) : null}
      {p.notice ? <NoticeBar notice={p.notice} m={m} /> : null}
      <FlowBox id="flow-box" m={m} busy={p.busy} inputRef={p.flowRef} onSend={p.onSend} />
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={p.onMic}
          disabled={p.micState === "thinking" || p.micState === "starting"}
          aria-pressed={listening}
          className={`press inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium disabled:opacity-60 ${
            listening ? "bg-urgent border-urgent text-white" : "border-line bg-surface text-ink hover:bg-canvas"
          }`}
        >
          {listening ? <StopIcon className="size-4" /> : <MicIcon className="size-4" />}
          {listening ? m.micStop : m.micSmall}
        </button>
        <a
          href="https://wisprflow.ai"
          target="_blank"
          rel="noreferrer"
          className="text-ink-soft hover:text-primary inline-flex min-h-9 items-center gap-1 text-xs font-medium"
        >
          <LinkIcon className="size-3" />
          {landing.getFlow[p.lang]}
        </a>
      </div>
    </div>
  );
}
