"use client";

import type { RefObject } from "react";
import type { Messages } from "@/i18n";
import { MicButton, type MicState } from "../MicButton";
import { KeyboardIcon } from "../ui/icons";
import { FlowBox } from "./FlowBox";
import { ListeningPanel, NoticeBar } from "./Listening";
import type { Notice } from "./useCaseSession";

type DockProps = {
  m: Messages;
  micState: MicState;
  isDemo: boolean;
  startedAt: number | null;
  liveText: string;
  analyser: RefObject<AnalyserNode | null>;
  notice: Notice | null;
  busy: boolean;
  typing: boolean;
  setTyping: (open: boolean) => void;
  onMic: () => void;
  onSend: (text: string, mode: "flow" | "text") => void;
};

/** The mic, docked at the bottom centre and always in reach; typing or Wispr Flow as the quieter way. */
export function Dock(p: DockProps) {
  const { m, micState } = p;
  const listening = micState === "listening";
  const label = p.isDemo ? m.demoNext : listening ? m.micStop : m.micLabel;

  return (
    <div className="bg-canvas shadow-dock relative px-4 pt-3 pb-3">
      <p role="status" aria-live="polite" className="sr-only">
        {listening ? m.listening : micState === "thinking" ? m.thinking : ""}
      </p>

      {listening ? (
        <div className="mb-3">
          <ListeningPanel
            title={m.listening}
            hint={m.tapWhenDone}
            startedAt={p.startedAt}
            liveText={p.liveText}
            analyser={p.analyser}
          />
        </div>
      ) : null}

      {p.notice ? (
        <div className="mb-3">
          <NoticeBar notice={p.notice} m={m} />
        </div>
      ) : null}

      {p.typing && !p.isDemo ? (
        <div className="mb-3">
          <FlowBox
            id="type-box"
            m={m}
            busy={p.busy}
            autoFocus
            onSend={(text, mode) => {
              p.onSend(text, mode);
              p.setTyping(false);
            }}
          />
        </div>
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
