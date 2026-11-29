"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Language } from "@/domain/language";
import { messages, t } from "@/i18n";
import { toSpeechLocale } from "@/providers/speechLanguage";
import { GREETING } from "@/reply/templates";
import type { ScriptId } from "@/rules/types";
import { buildScript } from "@/scripts";
import type { MicState } from "../MicButton";
import type { TurnView } from "../client/api";
import { useUiLanguage } from "../client/prefs";
import { startFlag } from "../client/startCase";
import { useWide } from "../client/useWide";
import { PlayIcon } from "../ui/icons";
import { SpeakerProvider, useSpeaker } from "../voice/Speaker";
import { useRecorder, type RecordingResult } from "../voice/useRecorder";
import { CaseHeader } from "./CaseHeader";
import { Conversation } from "./Conversation";
import { Dock } from "./Dock";
import { EXAMPLE_STORY } from "./example";
import { HaqTab } from "./HaqTab";
import { MicHelp, type MicProblem } from "./MicHelp";
import { QuestionCard } from "./QuestionCard";
import { SpeakForMe } from "./SpeakForMe";
import { UrgentCard } from "./UrgentCard";
import { useCaseNow } from "./useCaseClock";
import { useCaseSession } from "./useCaseSession";
import { WideInput } from "./WideInput";

/** One column on every screen, so a phone and a laptop read the same way. */
const COLUMN = "mx-auto w-full max-w-2xl px-4 sm:px-6";

export function CaseApp({ caseId }: { caseId: string }) {
  return (
    <SpeakerProvider>
      <CaseScreen caseId={caseId} />
    </SpeakerProvider>
  );
}

/**
 * The whole product on one screen, top to bottom: the one thing to do now
 * (with the words to say), the talk, and what the family may be owed. The
 * place to speak stays at the bottom.
 */
function CaseScreen({ caseId }: { caseId: string }) {
  const [lang, setLang] = useUiLanguage();
  const m = messages[lang];
  const speaker = useSpeaker();
  const wide = useWide();
  const [showAll, setShowAll] = useState(false);
  const [scriptId, setScriptId] = useState<ScriptId | null>(null);
  const [typing, setTyping] = useState(false);
  const [micProblem, setMicProblem] = useState<MicProblem | null>(null);
  const [cardHidden, setCardHidden] = useState(false);
  const flowBox = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLElement>(null);
  const fullCard = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const onReply = useCallback(
    (turn: TurnView) => {
      const saathi = turn.state.turns.findLast((t) => t.role === "saathi");
      if (saathi) speaker.play(`turn:${saathi.turnId}`, turn.tts, { auto: true });
    },
    [speaker],
  );
  const session = useCaseSession(caseId, onReply);
  const { view, phase } = session;
  const state = view?.state;

  // Before anyone speaks we greet in the UI language.
  const replyLanguage: Language = state?.preferredLanguage ?? (lang === "en" ? "en" : "hi");

  const onRecorded = useCallback(
    (r: RecordingResult) => {
      switch (r.kind) {
        case "audio":
          return void session.sayAudio(r.blob);
        case "text":
          return void session.sayText(r.text, "voice");
        case "empty":
          return session.showNotice("notHeard");
        case "denied":
        case "failed":
          return setMicProblem("denied");
        case "unsupported":
          return setMicProblem("unsupported");
      }
    },
    [session],
  );

  const recorder = useRecorder({
    mode: view?.mode.stt === "sarvam" ? "audio" : "browser",
    locale: toSpeechLocale(replyLanguage),
    onResult: onRecorded,
  });

  const thinking = phase === "thinking";
  const micState: MicState =
    recorder.status !== "idle" ? recorder.status : thinking ? "thinking" : "idle";

  const onMic = useCallback(() => {
    if (recorder.status === "listening") return recorder.stop();
    if (recorder.status === "starting") return recorder.cancel();
    speaker.stop();
    setMicProblem(null);
    setTyping(false);
    void recorder.start();
  }, [recorder, speaker]);

  const tryExample = useCallback(() => {
    speaker.stop();
    void session.sayText(EXAMPLE_STORY, "text");
  }, [session, speaker]);

  // Arriving from the home screen: start listening, or send the example, straight away.
  useEffect(() => {
    if (!view || started.current) return;
    started.current = true;
    let flag: string | null = null;
    try {
      flag = sessionStorage.getItem(startFlag(caseId));
      sessionStorage.removeItem(startFlag(caseId));
    } catch {
      flag = null;
    }
    if (flag === "example") return tryExample();
    // On a laptop the Wispr Flow box is the way in; on a phone, the mic.
    if (flag === "listen") {
      if (wide) flowBox.current?.focus();
      else void recorder.start();
    }
  }, [caseId, recorder, tryExample, view, wide]);

  const turnCount = state?.turns.length ?? 0;
  const hasView = view !== null;

  // Each new line of talk scrolls into view, down to the question below it.
  useEffect(() => {
    if (!hasView || turnCount === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottom.current?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, [turnCount, phase, hasView]);

  // Once the full urgent card scrolls away, a slim copy stays pinned on top.
  useEffect(() => {
    const card = fullCard.current;
    if (!card || !scroller.current) return;
    const io = new IntersectionObserver(([entry]) => setCardHidden(!entry?.isIntersecting), {
      root: scroller.current,
      threshold: 0.35,
    });
    io.observe(card);
    return () => io.disconnect();
  }, [hasView, turnCount]);

  const nowMs = useCaseNow(state?.clockOffsetMs ?? 0);
  const script = useMemo(
    () =>
      scriptId && view ? buildScript(scriptId, view.state, view.evaluation, replyLanguage) : null,
    [scriptId, view, replyLanguage],
  );
  const closeScript = useCallback(() => setScriptId(null), []);

  if (!view) {
    return (
      <div className="flex h-dvh flex-col">
        <CaseHeader view={null} lang={lang} setLang={setLang} m={m} wide={wide} />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          {phase === "failed" ? (
            <>
              <p className="text-xl font-semibold">{m.loadError}</p>
              <button
                type="button"
                onClick={() => void session.reload()}
                className="press bg-primary min-h-14 rounded-2xl px-6 text-lg font-bold text-white"
              >
                {m.retry}
              </button>
              <Link
                href="/"
                className="text-primary min-h-12 text-lg font-semibold underline underline-offset-4"
              >
                {m.goHome}
              </Link>
            </>
          ) : (
            <p role="status" className="text-ink-soft text-lg">
              {m.loading}
            </p>
          )}
        </main>
      </div>
    );
  }

  const { evaluation, question } = view;
  const top = evaluation.actions[0];
  const told = view.state.turns.some((t) => t.role === "user");
  const turns = showAll ? view.state.turns : view.state.turns.slice(-2);

  const urgent = (variant: "full" | "bar") =>
    top ? (
      <UrgentCard
        variant={variant}
        action={top}
        clock={evaluation.clocks.find((c) => c.id === top.clockId)}
        nowMs={nowMs}
        lang={lang}
        m={m}
        onSpeakForMe={() => top.scriptId && setScriptId(top.scriptId)}
      />
    ) : null;

  return (
    <div className="flex h-dvh flex-col">
      <CaseHeader
        view={view}
        lang={lang}
        setLang={setLang}
        m={m}
        fellBack={session.fallbacks.length > 0}
        wide={wide}
      />

      <main ref={scroller} className="flex-1 overflow-y-auto">
        <div className={`${COLUMN} flex flex-col gap-4 pb-6`}>
          {/* 1. The one thing to do now, with the words to say. */}
          {told && top ? (
            <>
              {cardHidden ? (
                // A zero-height sticky anchor: the bar floats over the page without moving it.
                <div className="sticky top-0 z-10 -mx-4 h-0 sm:-mx-6">
                  <div className="bg-canvas/95 px-4 pt-2 pb-2 backdrop-blur sm:px-6">
                    {urgent("bar")}
                  </div>
                </div>
              ) : null}
              <div ref={fullCard} className="pt-4">
                {urgent("full")}
              </div>
            </>
          ) : (
            <div className="pt-4" />
          )}

          {/* 2. The talk: only the latest exchange unless asked. */}
          {view.state.turns.length > 2 ? (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="press text-primary self-center rounded-full px-4 py-2 text-base font-semibold underline underline-offset-4"
            >
              {showAll
                ? m.hideEarlier
                : t(lang, "showEarlier", { n: String(view.state.turns.length) })}
            </button>
          ) : null}
          <Conversation
            greeting={
              showAll || !told ? { text: GREETING[replyLanguage], language: replyLanguage } : null
            }
            turns={turns}
            voices={session.voices}
            pendingText={session.pendingText}
            thinking={thinking}
            progress={session.progress}
            m={m}
          />
          {!told && !thinking ? (
            <button
              type="button"
              onClick={tryExample}
              className="press border-primary text-primary inline-flex min-h-14 items-center justify-center gap-2 self-start rounded-2xl border-2 px-5 text-lg font-semibold"
            >
              <PlayIcon className="size-5" />
              {m.tryExample}
            </button>
          ) : null}
          {question && told && !thinking ? (
            <QuestionCard
              question={question}
              language={replyLanguage}
              disabled={thinking || micState === "listening"}
              m={m}
              onAnswer={(a) => void session.answer(question.factKey, a)}
            />
          ) : null}
          <div ref={bottom} />

          {/* 3. What the family may be owed, once there is something to go on. */}
          {told ? (
            <section aria-label={m.tabHaq} className="-mx-4 sm:-mx-6">
              <HaqTab
                state={view.state}
                evaluation={evaluation}
                lang={lang}
                m={m}
                onOpenScript={setScriptId}
              />
            </section>
          ) : null}
        </div>
      </main>

      {micProblem ? (
        <div className={`${COLUMN} pb-2`}>
          <MicHelp
            problem={micProblem}
            m={m}
            onRetry={() => {
              setMicProblem(null);
              onMic();
            }}
            onType={() => {
              setMicProblem(null);
              if (wide) flowBox.current?.focus();
              else setTyping(true);
            }}
            onClose={() => setMicProblem(null)}
          />
        </div>
      ) : null}

      {wide ? (
        <div className="border-line border-t">
          <div className={`${COLUMN} pt-3 pb-4`}>
            <WideInput
              m={m}
              lang={lang}
              micState={micState}
              startedAt={recorder.startedAt}
              liveText={recorder.liveText}
              analyser={recorder.analyser}
              notice={session.notice}
              busy={thinking}
              flowRef={flowBox}
              onMic={onMic}
              onSend={(text, mode) => void session.sayText(text, mode)}
            />
          </div>
        </div>
      ) : (
        <Dock
          m={m}
          micState={micState}
          startedAt={recorder.startedAt}
          liveText={recorder.liveText}
          analyser={recorder.analyser}
          notice={session.notice}
          busy={thinking}
          typing={typing}
          setTyping={setTyping}
          onMic={onMic}
          onSend={(text, mode) => void session.sayText(text, mode)}
        />
      )}

      {script ? <SpeakForMe script={script} lang={lang} m={m} onClose={closeScript} /> : null}
    </div>
  );
}
