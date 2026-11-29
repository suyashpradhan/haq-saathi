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
import { evidenceApi, type TurnView } from "../client/api";
import { useUiLanguage } from "../client/prefs";
import { startFlag } from "../client/startCase";
import { SpeakerProvider, useSpeaker } from "../voice/Speaker";
import { useRecorder, type RecordingResult } from "../voice/useRecorder";
import { CaseHeader } from "./CaseHeader";
import { Conversation } from "./Conversation";
import { DemoBar } from "./DemoBar";
import { Dock } from "./Dock";
import { GawahTab } from "./GawahTab";
import { KagazTab } from "./KagazTab";
import { HaqTab } from "./HaqTab";
import { NoticeBar } from "./Listening";
import { MicHelp, type MicProblem } from "./MicHelp";
import { QuestionCard } from "./QuestionCard";
import { SpeakForMe } from "./SpeakForMe";
import { TabBar, type TabId } from "./TabBar";
import { UrgentCard } from "./UrgentCard";
import { useCaseNow } from "./useCaseClock";
import { useCaseSession } from "./useCaseSession";
import { useDemoDirector } from "./useDemoDirector";
import { useWide } from "../client/useWide";
import { FactsPanel } from "./FactsPanel";
import { WideInput } from "./WideInput";
import { Workspace, type SideTab } from "./Workspace";

/** Phones (and narrow windows) keep the one-column tab layout, centred. */
const PHONE_FRAME =
  "border-line bg-canvas mx-auto flex h-dvh w-full max-w-[480px] flex-col min-[481px]:border-x";

type MicUser = "turn" | "diary" | "witness";

export function CaseApp({ caseId }: { caseId: string }) {
  return (
    <SpeakerProvider>
      <CaseScreen caseId={caseId} />
    </SpeakerProvider>
  );
}

function CaseScreen({ caseId }: { caseId: string }) {
  const [lang, setLang] = useUiLanguage();
  const m = messages[lang];
  const speaker = useSpeaker();
  const wide = useWide();
  const [tab, setTab] = useState<TabId>("now");
  const [sideTab, setSideTab] = useState<SideTab>("haq");
  const [showAll, setShowAll] = useState(false);
  const talkScroller = useRef<HTMLDivElement>(null);
  const flowBox = useRef<HTMLTextAreaElement>(null);
  const [scriptId, setScriptId] = useState<ScriptId | null>(null);
  const [typing, setTyping] = useState(false);
  const [diaryTyping, setDiaryTyping] = useState(false);
  const [summaryBusy, setSummaryBusy] = useState(false);
  /** The main mic serves the Abhi conversation and the Kagaz diary; this says which. */
  const micTarget = useRef<"turn" | "diary">("turn");
  const [micOwner, setMicOwner] = useState<"turn" | "diary">("turn");
  const started = useRef(false);
  const scroller = useRef<HTMLElement>(null);
  const fullCard = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const [cardHidden, setCardHidden] = useState(false);
  const [micProblem, setMicProblem] = useState<{ problem: MicProblem; user: MicUser } | null>(null);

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

  // Before anyone speaks we greet in the UI language; the demo is Sunita's Hinglish.
  const replyLanguage: Language =
    state?.preferredLanguage ?? (state?.isDemo ? "hinglish" : lang === "en" ? "en" : "hi");

  const onRecorded = useCallback(
    (r: RecordingResult) => {
      const diary = micTarget.current === "diary";
      switch (r.kind) {
        case "audio":
          return void (diary
            ? session.noteDiary({ blob: r.blob, durationSec: r.durationSec })
            : session.sayAudio(r.blob));
        case "text":
          return void (diary
            ? session.noteDiary({ text: r.text })
            : session.sayText(r.text, "voice"));
        case "empty":
          return session.showNotice("notHeard");
        case "denied":
        case "failed":
          return setMicProblem({ problem: "denied", user: micTarget.current });
        case "unsupported":
          return setMicProblem({ problem: "unsupported", user: micTarget.current });
      }
    },
    [session],
  );

  const recorder = useRecorder({
    mode: view?.mode.stt === "sarvam" ? "audio" : "browser",
    locale: toSpeechLocale(replyLanguage),
    onResult: onRecorded,
  });

  const [witnessLanguage, setWitnessLanguage] = useState<Language | null>(null);
  const witnessLang: Language =
    witnessLanguage ?? (replyLanguage === "hinglish" ? "hi" : replyLanguage);

  const onWitnessRecorded = useCallback(
    (r: RecordingResult) => {
      switch (r.kind) {
        case "audio":
          return void session.recordWitness({
            blob: r.blob,
            durationSec: r.durationSec,
            ...(r.text ? { text: r.text, language: witnessLang } : {}),
          });
        case "text":
        case "empty":
          return session.showNotice("notHeard");
        case "denied":
        case "failed":
          return setMicProblem({ problem: "denied", user: "witness" });
        case "unsupported":
          return setMicProblem({ problem: "unsupported", user: "witness" });
      }
    },
    [session, witnessLang],
  );

  // A witness may pause to think: wait longer before stopping, and allow a longer account.
  const witnessRecorder = useRecorder({
    mode: view?.mode.stt === "sarvam" ? "audio" : "browser",
    locale: toSpeechLocale(witnessLang),
    keepAudio: true,
    silenceMs: 4_000,
    maxMs: 180_000,
    onResult: onWitnessRecorded,
  });

  const micState: MicState =
    recorder.status !== "idle" && micOwner === "turn"
      ? recorder.status
      : phase === "thinking"
        ? "thinking"
        : "idle";
  const diaryMicState: MicState =
    recorder.status !== "idle" && micOwner === "diary" ? recorder.status : "idle";

  const toggleMain = useCallback(
    (target: "turn" | "diary") => {
      if (recorder.status === "listening") return recorder.stop();
      if (recorder.status === "starting") return recorder.cancel();
      speaker.stop();
      setMicProblem(null);
      micTarget.current = target;
      setMicOwner(target);
      (target === "turn" ? setTyping : setDiaryTyping)(false);
      void recorder.start();
    },
    [recorder, speaker],
  );

  const onMic = useCallback(() => {
    if (!view) return;
    if (view.state.isDemo) return void session.playDemo();
    toggleMain("turn");
  }, [session, toggleMain, view]);

  const onDiaryMic = useCallback(() => {
    if (!view) return;
    if (view.state.isDemo) return void session.noteDiary({});
    toggleMain("diary");
  }, [session, toggleMain, view]);

  const onWitness = useCallback(() => {
    if (!view) return;
    if (view.state.isDemo) return void session.recordWitness({});
    if (witnessRecorder.status === "listening") return witnessRecorder.stop();
    if (witnessRecorder.status === "starting") return witnessRecorder.cancel();
    speaker.stop();
    setMicProblem(null);
    void witnessRecorder.start();
  }, [session, speaker, view, witnessRecorder]);

  const playSummary = useCallback(
    (opts: { auto?: boolean } = {}) => {
      async function attempt(): Promise<void> {
        setSummaryBusy(true);
        const res = await evidenceApi.summary(caseId);
        setSummaryBusy(false);
        if (!res.ok) return session.showNotice("networkError", () => void attempt());
        speaker.play("summary", res.data.tts, opts);
      }
      return attempt();
    },
    [caseId, session, speaker],
  );

  const onListen = useCallback(() => {
    if (speaker.playingKey === "summary") return speaker.stop();
    void playSummary();
  }, [playSummary, speaker]);

  // On a laptop "now" is always on screen; the other tabs live in the side panel.
  const go = useCallback(
    (target: TabId) => {
      if (!wide) return setTab(target);
      if (target !== "now") setSideTab(target);
    },
    [wide],
  );

  const demo = useDemoDirector({
    view,
    session,
    speaking: speaker.playingKey !== null,
    muted: speaker.muted,
    stopSpeech: speaker.stop,
    go,
    playSummary: () => playSummary({ auto: true }),
    uiLanguage: lang,
  });
  const { setAuto: setDemoAuto } = demo;

  const retryMic = useCallback(
    (user: MicUser) => {
      setMicProblem(null);
      if (user === "witness") onWitness();
      else toggleMain(user);
    },
    [onWitness, toggleMain],
  );

  // Leaving a tab mid-recording keeps what was said rather than recording out of sight.
  useEffect(() => {
    if (wide) return;
    if (tab !== "gawah" && witnessRecorder.status === "listening") witnessRecorder.stop();
    if (recorder.status === "listening") {
      const owner = micOwner === "turn" ? "now" : "kagaz";
      if (tab !== owner) recorder.stop();
    }
  }, [micOwner, recorder, tab, wide, witnessRecorder]);

  // Arriving from the home screen: start listening, or greet the demo, straight away.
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
    // On a laptop the Wispr Flow box is the way in; on a phone, the mic.
    if (flag === "listen" && !view.state.isDemo) {
      if (wide) flowBox.current?.focus();
      else void recorder.start();
    }
    if (flag === "greet") {
      setDemoAuto(true);
      speaker.play(
        "turn:greeting",
        { text: GREETING[replyLanguage], language: replyLanguage },
        { auto: true },
      );
    }
  }, [caseId, recorder, replyLanguage, setDemoAuto, speaker, view, wide]);

  const turnCount = state?.turns.length ?? 0;
  const hasView = view !== null;

  // Every other tab opens at its top.
  useEffect(() => {
    if (tab !== "now" && scroller.current) scroller.current.scrollTop = 0;
  }, [tab]);

  // Each new line of talk scrolls into view, down to the question below it.
  useEffect(() => {
    if ((!wide && tab !== "now") || !hasView) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottom.current?.scrollIntoView({ block: "end", behavior: reduce ? "auto" : "smooth" });
  }, [turnCount, phase, tab, hasView, wide]);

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
  }, [tab, hasView]);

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
  const thinking = phase === "thinking";
  const isDemo = view.state.isDemo;
  const papersHref = `/case/${encodeURIComponent(caseId)}/papers`;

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
        onRecordWitness={() => go("gawah")}
      />
    ) : null;

  const talk = (
    <>
      {isDemo && view.state.turns.length === 0 ? (
        <p className="text-ink-soft text-base">{m.demoHint}</p>
      ) : null}
      {view.state.turns.length > 2 ? (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="press text-primary self-center rounded-full px-4 py-2 text-base font-semibold underline underline-offset-4"
        >
          {showAll ? m.hideEarlier : t(lang, "showEarlier", { n: String(view.state.turns.length) })}
        </button>
      ) : null}
      <Conversation
        greeting={
          showAll || view.state.turns.length === 0
            ? { text: GREETING[replyLanguage], language: replyLanguage }
            : null
        }
        turns={showAll ? view.state.turns : view.state.turns.slice(-2)}
        voices={session.voices}
        pendingText={session.pendingText}
        thinking={thinking}
        progress={session.progress}
        typing={session.typing}
        m={m}
      />
      {/* Until they have told the story, the only question is the greeting's "kya hua?". */}
      {question && !thinking && view.state.turns.some((t) => t.role === "user") ? (
        <QuestionCard
          question={question}
          language={replyLanguage}
          disabled={thinking || micState === "listening"}
          m={m}
          onAnswer={(a) => void session.answer(question.factKey, a)}
        />
      ) : null}
      <div ref={bottom} />
    </>
  );

  const haq = (
    <HaqTab
      state={view.state}
      evaluation={evaluation}
      lang={lang}
      m={m}
      onOpenScript={setScriptId}
    />
  );

  const gawah = (
    <GawahTab
      state={view.state}
      lang={lang}
      m={m}
      micState={witnessRecorder.status === "idle" ? "idle" : witnessRecorder.status}
      startedAt={witnessRecorder.startedAt}
      liveText={witnessRecorder.liveText}
      analyser={witnessRecorder.analyser}
      working={session.working === "witness"}
      added={session.added}
      notice={session.notice}
      pickLanguage={
        view.mode.stt === "browser" && !isDemo
          ? { value: witnessLang, set: setWitnessLanguage }
          : null
      }
      answering={thinking}
      onRecord={onWitness}
      onConfirm={(key, answer) => void session.answer(key, answer)}
    />
  );

  const kagaz = (
    <KagazTab
      state={view.state}
      lang={lang}
      m={m}
      micState={diaryMicState}
      startedAt={recorder.startedAt}
      liveText={recorder.liveText}
      analyser={recorder.analyser}
      working={session.working === "diary"}
      added={session.added}
      notice={session.notice}
      typing={diaryTyping}
      setTyping={setDiaryTyping}
      onMic={onDiaryMic}
      onType={(text) => void session.noteDiary({ text })}
      listen={{
        playing: speaker.playingKey === "summary",
        busy: summaryBusy,
        onPress: onListen,
      }}
      papersHref={papersHref}
    />
  );

  const micHelp = micProblem ? (
    <div className="px-4 pb-2">
      <MicHelp
        problem={micProblem.problem}
        m={m}
        onRetry={() => retryMic(micProblem.user)}
        onType={
          micProblem.user === "witness"
            ? null
            : () => {
                const user = micProblem.user;
                setMicProblem(null);
                if (user === "diary") {
                  go("kagaz");
                  setDiaryTyping(true);
                } else if (wide) {
                  flowBox.current?.focus();
                } else {
                  setTab("now");
                  setTyping(true);
                }
              }
        }
        onClose={() => setMicProblem(null)}
      />
    </div>
  ) : null;

  const demoBar = <DemoBar demo={demo} lang={lang} m={m} papersHref={papersHref} />;
  const speakForMe = script ? (
    <SpeakForMe script={script} lang={lang} m={m} onClose={closeScript} />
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

  if (wide) {
    return (
      <>
        <Workspace
          m={m}
          header={header}
          mainRef={talkScroller}
          top={urgent("full")}
          main={talk}
          mainFooter={
            isDemo ? (
              session.notice ? (
                <NoticeBar notice={session.notice} m={m} />
              ) : null
            ) : (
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
            )
          }
          sideTab={sideTab}
          onSideTab={setSideTab}
          side={
            sideTab === "haq" ? (
              haq
            ) : sideTab === "facts" ? (
              <FactsPanel state={view.state} lang={lang} m={m} />
            ) : sideTab === "gawah" ? (
              gawah
            ) : (
              kagaz
            )
          }
          bottom={
            <>
              {micHelp}
              {isDemo ? demoBar : null}
            </>
          }
        />
        {speakForMe}
      </>
    );
  }

  return (
    <div className={PHONE_FRAME}>
      {header}

      <main ref={scroller} className="flex-1 overflow-y-auto">
        <div id="case-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
          {tab === "now" ? (
            <div className="flex flex-col gap-4 px-4 pb-5">
              {top ? (
                <>
                  {cardHidden ? (
                    // A zero-height sticky anchor: the bar floats over the talk without moving it.
                    <div className="sticky top-0 z-10 -mx-4 h-0">
                      <div className="bg-canvas/95 px-4 pt-2 pb-2 backdrop-blur">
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
              {talk}
            </div>
          ) : tab === "haq" ? (
            haq
          ) : tab === "gawah" ? (
            gawah
          ) : (
            kagaz
          )}
        </div>
      </main>

      {micHelp}

      {isDemo ? (
        <>
          {tab === "now" && session.notice ? (
            <div className="px-4 pb-2">
              <NoticeBar notice={session.notice} m={m} />
            </div>
          ) : null}
          {demoBar}
        </>
      ) : tab === "now" ? (
        <Dock
          m={m}
          micState={micState}
          isDemo={isDemo}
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
      ) : null}

      <TabBar current={tab} onChange={setTab} m={m} />

      {speakForMe}
    </div>
  );
}
