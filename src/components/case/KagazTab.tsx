"use client";

import Link from "next/link";
import type { RefObject } from "react";
import type { CaseState } from "@/domain/caseState";
import { FACT_KEYS } from "@/domain/facts";
import type { Messages, UiLanguage } from "@/i18n";
import { formatFactValue } from "@/i18n/factValue";
import { formatIstDateTime } from "@/i18n/format";
import { DEMO_COUNTS } from "@/demo/script";
import { MicButton, type MicState } from "../MicButton";
import { KeyboardIcon, PaperIcon, SpeakerIcon, StopIcon } from "../ui/icons";
import { factLabel } from "./GawahTab";
import { ListeningPanel, NoticeBar, TypeBox, WorkingCard } from "./Listening";
import type { Added, Notice } from "./useCaseSession";

type KagazProps = {
  state: CaseState;
  lang: UiLanguage;
  m: Messages;
  micState: MicState;
  startedAt: number | null;
  liveText: string;
  analyser: RefObject<AnalyserNode | null>;
  working: boolean;
  added: Added | null;
  notice: Notice | null;
  typing: boolean;
  setTyping: (open: boolean) => void;
  onMic: () => void;
  onType: (text: string) => void;
  listen: { playing: boolean; busy: boolean; onPress: () => void };
  papersHref: string;
};

type Moment =
  | { kind: "accident" | "admitted"; at: string }
  | { kind: "witness"; at: string; id: string }
  | { kind: "diary"; at: string; id: string; text: string }
  | { kind: "papers"; at: string };

/** Every dated thing in the case, oldest first. */
export function timeline(state: CaseState): Moment[] {
  const moments: Moment[] = [];
  const accident = state.facts.accidentTime;
  if (accident && accident.status !== "conflicting") {
    moments.push({ kind: "accident", at: accident.value });
  }
  const admitted = state.facts.hospitalAdmissionTime;
  if (admitted && admitted.status !== "conflicting") {
    moments.push({ kind: "admitted", at: admitted.value });
  }
  for (const w of state.witnesses) {
    moments.push({ kind: "witness", at: w.recordedAt, id: w.witnessId });
  }
  for (const d of state.diary)
    moments.push({ kind: "diary", at: d.at, id: d.entryId, text: d.text });
  // One pack makes several papers at the same moment: show it once.
  for (const at of new Set(state.documents.map((d) => d.at))) moments.push({ kind: "papers", at });
  return moments.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

const MOMENT_LABEL = {
  accident: "timelineAccident",
  admitted: "timelineAdmitted",
  witness: "timelineWitness",
  papers: "timelinePapers",
} as const;

/** Kagaz: hear the whole case, keep a spoken diary, and make the claim papers. */
export function KagazTab(p: KagazProps) {
  const { state, m, lang, micState } = p;
  const listening = micState === "listening";
  const label = state.isDemo ? m.kagazDiaryDemo : listening ? m.micStop : m.kagazDiary;
  // Once the demo's bundled notes are used up, its play button has nothing left to play.
  const canNote = !state.isDemo || state.diary.length < DEMO_COUNTS.diary;

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <h2 className="text-2xl font-bold">{m.kagazTitle}</h2>

      <button
        type="button"
        onClick={p.listen.onPress}
        disabled={p.listen.busy}
        aria-pressed={p.listen.playing}
        aria-busy={p.listen.busy || undefined}
        className="press bg-primary shadow-card flex min-h-16 items-center gap-4 rounded-2xl px-5 py-3 text-left text-white disabled:opacity-80"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15">
          {p.listen.playing ? <StopIcon className="size-6" /> : <SpeakerIcon className="size-7" />}
        </span>
        <span>
          <span className="block text-xl font-bold">
            {p.listen.busy ? m.thinking : p.listen.playing ? m.stop : m.kagazListen}
          </span>
          <span className="block text-base text-white/85">{m.kagazListenHint}</span>
        </span>
      </button>

      {canNote ? (
        <section className="bg-surface rounded-card shadow-card flex flex-col items-center gap-2 p-5 text-center">
          <MicButton
            size="dock"
            label={label}
            state={p.working ? "thinking" : micState}
            variant={state.isDemo ? "play" : "mic"}
            onPress={p.onMic}
          />
          <p aria-hidden="true" className="text-xl font-bold">
            {label}
          </p>
          {!state.isDemo ? <p className="text-ink-soft text-base">{m.kagazDiaryHint}</p> : null}
          {!state.isDemo && !listening && !p.typing ? (
            <button
              type="button"
              onClick={() => p.setTyping(true)}
              className="press text-ink-soft hover:text-ink inline-flex min-h-12 items-center gap-2 rounded-xl px-3 text-base"
            >
              <KeyboardIcon className="size-6" />
              {m.typeInstead}
            </button>
          ) : null}
        </section>
      ) : null}

      {p.typing && !state.isDemo ? (
        <TypeBox
          id="diary-box"
          m={m}
          placeholder={m.kagazDiaryHint}
          disabled={p.working}
          onCancel={() => p.setTyping(false)}
          onSend={(text) => {
            p.onType(text);
            p.setTyping(false);
          }}
        />
      ) : null}
      {listening ? (
        <ListeningPanel
          title={m.listening}
          hint={m.tapWhenDone}
          startedAt={p.startedAt}
          liveText={p.liveText}
          analyser={p.analyser}
        />
      ) : null}
      {p.working ? <WorkingCard label={m.kagazDiaryWorking} /> : null}
      <NoticeBar notice={p.notice} m={m} />

      <section className="bg-surface rounded-card shadow-card p-5">
        <div className="flex items-center gap-3">
          <span className="bg-primary-soft text-primary flex size-12 shrink-0 items-center justify-center rounded-full">
            <PaperIcon className="size-7" />
          </span>
          <h3 className="text-xl font-bold">{m.packTitle}</h3>
        </div>
        <p className="text-ink-soft mt-2 text-lg leading-snug">{m.packBody}</p>
        <Link
          href={p.papersHref}
          className={`press bg-primary mt-4 flex min-h-14 items-center justify-center rounded-2xl text-lg font-bold text-white ${
            p.working ? "" : state.documents.length > 0 ? "animate-rise" : ""
          }`}
        >
          {state.documents.length > 0 ? m.demoOpenPapers : m.packMake}
        </Link>
      </section>

      <section>
        <h3 className="mb-3 text-xl font-bold">{m.kagazTimeline}</h3>
        <Timeline state={state} lang={lang} m={m} added={p.added} />
      </section>
    </div>
  );
}

function Timeline({
  state,
  lang,
  m,
  added,
}: {
  state: CaseState;
  lang: UiLanguage;
  m: Messages;
  added: Added | null;
}) {
  const moments = timeline(state);
  if (moments.length === 0) return <p className="text-ink-soft text-lg">{m.kagazEmpty}</p>;
  return (
    <ol className="border-line ml-3 space-y-5 border-l-2 pl-5">
      {moments.map((moment) => {
        const key = "id" in moment ? moment.id : `${moment.kind}:${moment.at}`;
        const fresh = moment.kind === "diary" && added?.kind === "diary" && added.id === moment.id;
        return (
          <li key={key} className={`relative ${fresh ? "animate-rise" : ""}`}>
            <span
              aria-hidden="true"
              className={`absolute top-2 -left-[1.95rem] size-3.5 rounded-full ${
                moment.kind === "diary" ? "bg-primary" : "bg-ink-soft"
              }`}
            />
            <p className="text-ink-soft text-base">{formatIstDateTime(moment.at, lang)}</p>
            {moment.kind === "diary" ? (
              <>
                <p className="mt-1 text-lg leading-relaxed">{moment.text}</p>
                <DiaryFacts state={state} entryId={moment.id} lang={lang} m={m} />
              </>
            ) : (
              <p className="mt-1 text-lg font-semibold">{m[MOMENT_LABEL[moment.kind]]}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The case facts a diary note set, so the family sees the note was understood. */
function DiaryFacts(p: { state: CaseState; entryId: string; lang: UiLanguage; m: Messages }) {
  const facts = FACT_KEYS.flatMap((key) => {
    const fact = p.state.facts[key];
    return fact && fact.source === "diary" && fact.sourceTurnId === p.entryId
      ? [{ key, fact }]
      : [];
  });
  if (facts.length === 0) return null;
  return (
    <div className="mt-2">
      <p className="text-ink-soft text-base">{p.m.kagazUpdated}</p>
      <ul className="mt-1 flex flex-wrap gap-2">
        {facts.map(({ key, fact }) => (
          <li key={key} className="bg-pakka-soft rounded-xl px-3 py-1.5 text-base">
            <span className="text-ink-soft">{factLabel(key, p.lang)}: </span>
            <span className="font-semibold">{formatFactValue(key, fact.value, p.lang)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
