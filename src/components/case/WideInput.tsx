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
          className={`press inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-base font-semibold disabled:opacity-60 ${
            listening ? "bg-urgent border-urgent text-white" : "border-line bg-surface text-ink"
          }`}
        >
          {listening ? <StopIcon className="size-5" /> : <MicIcon className="size-5" />}
          {listening ? m.micStop : m.micSmall}
        </button>
        <a
          href="https://wisprflow.ai"
          target="_blank"
          rel="noreferrer"
          className="text-primary inline-flex min-h-11 items-center gap-1.5 text-base font-semibold underline underline-offset-4"
        >
          <LinkIcon className="size-4" />
          {landing.flow.getFlow[p.lang]}
        </a>
      </div>
    </div>
  );
}
