"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Language } from "@/domain/language";
import { messages, t } from "@/i18n";
import { guide } from "@/i18n/guide";
import { toSpeechLocale } from "@/providers/speechLanguage";
import { GREETING } from "@/reply/templates";
import type { ScriptId } from "@/rules/types";
import { buildScript } from "@/scripts";
import type { MicState } from "../MicButton";
import type { TurnView } from "../client/api";
import { useUiLanguage } from "../client/prefs";
import { startFlag } from "../client/startCase";
import { useWide } from "../client/useWide";
import { SpeakerProvider, useSpeaker } from "../voice/Speaker";
import { useRecorder, type RecordingResult } from "../voice/useRecorder";
import { CaseHeader } from "./CaseHeader";
import { OneColumn, TwoPane } from "./CaseLayouts";
import { Conversation } from "./Conversation";
import { Dock } from "./Dock";
import { EXAMPLE_STORY } from "./example";
import { HaqTab } from "./HaqTab";
import { HowItWorks } from "./HowItWorks";
import { MicHelp, type MicProblem } from "./MicHelp";
import { QuestionCard } from "./QuestionCard";
import { SpeakForMe } from "./SpeakForMe";
import { UrgentCard } from "./UrgentCard";
import { useCaseNow } from "./useCaseClock";
import { useCaseSession } from "./useCaseSession";
import { WideInput } from "./WideInput";

export function CaseApp({ caseId }: { caseId: string }) {
  return (
    <SpeakerProvider>
      <CaseScreen caseId={caseId} />
    </SpeakerProvider>
  );
}

/**
 * The whole product on one screen: the one thing to do now (with the words
 * to say), the talk, and what the family may be owed. Two panes on a laptop,
 * one column on a phone.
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
  const talkPane = useRef<HTMLDivElement>(null);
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
    bottom.current?.scrollIntoView({
      block: wide ? "end" : "center",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [turnCount, phase, hasView, wide]);

  // On a phone, once the full urgent card scrolls away, a slim copy stays pinned on top.
  useEffect(() => {
    const card = fullCard.current;
    if (wide || !card || !scroller.current) return;
    const io = new IntersectionObserver(([entry]) => setCardHidden(!entry?.isIntersecting), {
      root: scroller.current,
      threshold: 0.35,
    });
    io.observe(card);
    return () => io.disconnect();
  }, [hasView, turnCount, wide]);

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
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          {phase === "failed" ? (
            <>
              <p className="text-lg font-semibold">{m.loadError}</p>
              <button
                type="button"
                onClick={() => void session.reload()}
                className="press bg-primary min-h-10 rounded-lg px-4 text-sm font-semibold text-white"
              >
                {m.retry}
              </button>
              <Link
                href="/"
                className="text-primary min-h-10 text-sm font-medium underline underline-offset-4"
              >
                {m.goHome}
              </Link>
            </>
          ) : (
            <p role="status" className="text-ink-soft">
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
  // A laptop pane scrolls on its own, so it shows the whole talk; a phone shows the latest exchange.
  const allTurns = wide || showAll;
  const turns = allTurns ? view.state.turns : view.state.turns.slice(-2);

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

  const header = (
    <CaseHeader
      view={view}
      lang={lang}
      setLang={setLang}
      m={m}
      fellBack={session.fallbacks.length > 0}
      wide={wide}
    />
  );

  const talk = (
    <div className="flex flex-col gap-5">
      <Conversation
        greeting={
          allTurns || !told ? { text: GREETING[replyLanguage], language: replyLanguage } : null
        }
        turns={turns}
        voices={session.voices}
        pendingText={session.pendingText}
        thinking={thinking}
        progress={session.progress}
        playLabel={guide.playReply[lang]}
        m={m}
      />
      {question && told && !thinking ? (
        <QuestionCard
          question={question}
          disabled={thinking || micState === "listening"}
          m={m}
          onAnswer={(a) => void session.answer(question.factKey, a)}
        />
      ) : null}
      <div ref={bottom} />
    </div>
  );

  const owed = (
    <section aria-labelledby="haq-total">
      <HaqTab
        state={view.state}
        evaluation={evaluation}
        lang={lang}
        m={m}
        onOpenScript={setScriptId}
      />
    </section>
  );
  const howTo = <HowItWorks lang={lang} busy={thinking} onExample={tryExample} />;

  const micHelp = micProblem ? (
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
  ) : null;

  const overlay = script ? (
    <SpeakForMe script={script} lang={lang} m={m} onClose={closeScript} />
  ) : null;

  if (wide) {
    return (
      <TwoPane
        header={header}
        talkLabel={guide.conversation[lang]}
        talk={talk}
        talkRef={talkPane}
        input={
          <div className="flex flex-col gap-2">
            {micHelp}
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
        }
        results={
          told ? (
            <>
              {urgent("full")}
              {owed}
            </>
          ) : (
            howTo
          )
        }
        overlay={overlay}
      />
    );
  }

  return (
    <OneColumn
      header={header}
      scrollerRef={scroller}
      body={
        <>
          {told && top ? (
            <>
              {cardHidden ? (
                // A zero-height sticky anchor: the bar floats over the page without moving it.
                <div className="sticky top-0 z-10 -mx-4 h-0">
                  <div className="bg-canvas/95 px-4 pt-2 pb-2 backdrop-blur">{urgent("bar")}</div>
                </div>
              ) : null}
              <div ref={fullCard}>{urgent("full")}</div>
            </>
          ) : null}
          {view.state.turns.length > 2 ? (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="press text-primary self-center rounded-md px-3 py-1.5 text-sm font-medium underline underline-offset-4"
            >
              {showAll
                ? m.hideEarlier
                : t(lang, "showEarlier", { n: String(view.state.turns.length) })}
            </button>
          ) : null}
          {talk}
          {told ? owed : howTo}
        </>
      }
      footer={
        <>
          {micHelp ? <div className="px-4 pb-2">{micHelp}</div> : null}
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
        </>
      }
      overlay={overlay}
    />
  );
}
