"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_STEPS, demoProgress, type DemoStep } from "@/demo/script";
import type { UiLanguage } from "@/i18n";
import type { CaseView } from "../client/api";
import type { TabId } from "./TabBar";
import type { useCaseSession } from "./useCaseSession";

type Session = ReturnType<typeof useCaseSession>;

/** Long enough to read a card, short enough to keep a 3-minute video moving. */
const DWELL_MS = { start: 1_000, turn: 2_000, witness: 5_000, diary: 3_500, papers: 0 } as const;
/** Some browsers never report that speech ended; never wait longer than this. */
const SPEECH_WATCHDOG_MS = 40_000;

/** With the sound off, give people time to read the reply instead. */
function readingTime(text: string): number {
  return Math.min(8_000, Math.max(2_500, text.length * 45));
}

/**
 * Plays the demo story step by step: Sunita's six turns, the tea-stall
 * witness, two diary notes, then the claim papers and the spoken summary.
 * "Next" plays one step; auto play moves on once the reply has been heard.
 */
export function useDemoDirector(d: {
  view: CaseView | null;
  session: Session;
  speaking: boolean;
  muted: boolean;
  stopSpeech: () => void;
  go: (tab: TabId) => void;
  playSummary: () => Promise<void>;
  uiLanguage: UiLanguage;
}) {
  const { view, session, go, playSummary, uiLanguage, stopSpeech } = d;
  const isDemo = view?.state.isDemo ?? false;
  const stepIndex = view ? demoProgress(view.state) : 0;
  const step: DemoStep | null = DEMO_STEPS[stepIndex] ?? null;
  const [auto, setAuto] = useState(false);
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);

  const next = useCallback(async () => {
    if (!step || runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    stopSpeech();
    let ok = false;
    try {
      switch (step.kind) {
        case "turn":
          go("now");
          ok = await session.playDemo();
          break;
        case "witness":
          go("gawah");
          ok = await session.recordWitness({});
          break;
        case "diary":
          go("kagaz");
          ok = await session.noteDiary({});
          break;
        case "papers":
          go("kagaz");
          ok = await session.makePapers(uiLanguage);
          if (ok) await playSummary();
          break;
      }
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
    // A failed step would fail again at once; wait for a person to press Next.
    if (!ok) setAuto(false);
  }, [go, playSummary, session, step, stopSpeech, uiLanguage]);

  // The session hands out new functions every render (the clock ticks each
  // second); the timer below must not restart with them.
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  }, [next]);

  const busy = running || session.phase === "thinking" || session.working !== null;
  const finished = stepIndex >= DEMO_STEPS.length;
  const previous = DEMO_STEPS[stepIndex - 1]?.kind ?? "start";
  const lastReply = view?.state.turns.findLast((t) => t.role === "saathi")?.text ?? "";

  useEffect(() => {
    if (!isDemo || !auto || finished || busy) return;
    const dwell =
      previous === "turn" && d.muted ? readingTime(lastReply) : DWELL_MS[previous];
    const id = window.setTimeout(
      () => void nextRef.current(),
      d.speaking ? SPEECH_WATCHDOG_MS : dwell,
    );
    return () => window.clearTimeout(id);
  }, [auto, busy, d.muted, d.speaking, finished, isDemo, lastReply, previous, stepIndex]);

  return {
    isDemo,
    stepIndex,
    total: DEMO_STEPS.length,
    step,
    finished,
    busy,
    auto,
    setAuto,
    next,
  };
}

export type DemoDirector = ReturnType<typeof useDemoDirector>;
