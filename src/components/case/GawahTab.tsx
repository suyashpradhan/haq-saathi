"use client";

import { useState, type RefObject } from "react";
import type { CaseState, WitnessRecord } from "@/domain/caseState";
import { DEMO_COUNTS } from "@/demo/script";
import { FACT_KEYS, type FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import { t, type Messages, type UiLanguage } from "@/i18n";
import { formatFactValue } from "@/i18n/factValue";
import { formatIstDateTime, readablePlate } from "@/i18n/format";
import { FACT_LABELS } from "@/rules/labels";
import { MicButton, type MicState } from "../MicButton";
import { CheckIcon } from "../ui/icons";
import { SpeakButton } from "../ui/SpeakButton";
import { ListeningPanel, NoticeBar, WorkingCard } from "./Listening";
import type { Added, Notice } from "./useCaseSession";

const WITNESS_LANGUAGES: { id: Language; label: string }[] = [
  { id: "hi", label: "हिंदी" },
  { id: "en", label: "English" },
  { id: "kn", label: "ಕನ್ನಡ" },
];

const plateLabel = (plate: string) =>
  plate.includes("*") ? `${readablePlate(plate)}…` : readablePlate(plate);

/** Fact labels are written to sit mid-sentence; as a heading they need a capital. */
export const factLabel = (key: FactKey, lang: UiLanguage) => {
  const label = FACT_LABELS[key][lang];
  return label.charAt(0).toUpperCase() + label.slice(1);
};

type GawahProps = {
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
  /** Only the browser's recogniser needs to be told the language; the speech service detects it. */
  pickLanguage: { value: Language; set: (l: Language) => void } | null;
  answering: boolean;
  onRecord: () => void;
  onConfirm: (key: FactKey, answer: "yes" | "no") => void;
};

/** Gawah: one tap records a bystander, kept as a hashed, timestamped note. */
export function GawahTab(p: GawahProps) {
  const { state, m, micState } = p;
  const listening = micState === "listening";
  const label = state.isDemo ? m.gawahDemo : listening ? m.gawahStop : m.gawahRecord;
  const canRecord = !state.isDemo || state.witnesses.length < DEMO_COUNTS.witnesses;

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <h2 className="text-2xl font-bold">{m.gawahTitle}</h2>

      {canRecord ? (
        <section className="bg-surface rounded-card shadow-card flex flex-col items-center gap-3 p-5 text-center">
          <p className="text-lg leading-snug">{m.gawahGuide}</p>
          {p.pickLanguage && !listening ? (
            <fieldset className="w-full">
              <legend className="text-ink-soft mb-2 text-base">{m.gawahLanguage}</legend>
              <div className="bg-canvas grid grid-cols-3 gap-1 rounded-2xl p-1">
                {WITNESS_LANGUAGES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={p.pickLanguage?.value === l.id}
                    onClick={() => p.pickLanguage?.set(l.id)}
                    lang={l.id}
                    className={`press min-h-12 rounded-xl text-lg font-semibold ${
                      p.pickLanguage?.value === l.id ? "bg-primary text-white" : "text-ink"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : null}
          <MicButton
            label={label}
            state={p.working ? "thinking" : micState}
            variant={state.isDemo ? "play" : "mic"}
            onPress={p.onRecord}
          />
          <p aria-hidden="true" className="text-xl font-bold">
            {label}
          </p>
        </section>
      ) : null}

      {listening ? (
        <ListeningPanel
          title={m.gawahListening}
          hint={m.tapWhenDone}
          startedAt={p.startedAt}
          liveText={p.liveText}
          analyser={p.analyser}
        />
      ) : null}
      {p.working ? <WorkingCard label={m.gawahWorking} /> : null}
      <NoticeBar notice={p.notice} m={m} />

      {state.witnesses.length === 0 && !p.working ? (
        <p className="text-ink-soft text-lg">{m.gawahWhy}</p>
      ) : null}

      {[...state.witnesses].reverse().map((w) => (
        <WitnessCard
          key={w.witnessId}
          witness={w}
          state={state}
          lang={p.lang}
          m={m}
          fresh={p.added?.kind === "witness" && p.added.id === w.witnessId}
          answering={p.answering}
          onConfirm={p.onConfirm}
        />
      ))}
    </div>
  );
}

function WitnessCard(p: {
  witness: WitnessRecord;
  state: CaseState;
  lang: UiLanguage;
  m: Messages;
  fresh: boolean;
  answering: boolean;
  onConfirm: (key: FactKey, answer: "yes" | "no") => void;
}) {
  const { witness: w, m, lang } = p;
  const [fullHash, setFullHash] = useState(false);
  const chips = [w.vehicle.colour, w.vehicle.type, w.vehicle.numberPartial, w.vehicle.direction]
    .filter((v): v is string => Boolean(v))
    .map((v) => (v === w.vehicle.numberPartial ? plateLabel(v) : v));
  const facts = FACT_KEYS.flatMap((key) => {
    const fact = p.state.facts[key];
    return fact && fact.source === "witness" && fact.sourceTurnId === w.witnessId
      ? [{ key, fact }]
      : [];
  });

  return (
    <article
      aria-label={`${m.gawahTitle}, ${formatIstDateTime(w.recordedAt, lang)}`}
      className={`bg-surface rounded-card shadow-card p-5 ${p.fresh ? "animate-rise" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-ink-soft text-base">
          {formatIstDateTime(w.recordedAt, lang)} ·{" "}
          {t(lang, "gawahDuration", { n: String(w.durationSec) })}
          {w.witnessDetails.role ? ` · ${w.witnessDetails.role}` : ""}
        </p>
        <SpeakButton
          id={`witness:${w.witnessId}`}
          text={w.transcript}
          language={w.language}
          label={m.listen}
          stopLabel={m.stop}
        />
      </div>

      <h3 className="mt-2 text-base font-semibold">{m.gawahSaid}</h3>
      <p className="mt-1 text-lg leading-relaxed" lang={w.language === "kn" ? "kn" : undefined}>
        {w.transcript}
      </p>
      {w.translationEn ? (
        <p className="text-ink-soft mt-3 text-lg leading-relaxed" lang="en">
          <span className="text-ink font-semibold">{m.inEnglish}: </span>
          {w.translationEn}
        </p>
      ) : null}

      {chips.length > 0 ? (
        <>
          <h3 className="mt-4 text-base font-semibold">{m.gawahVehicle}</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {chips.map((c) => (
              <li
                key={c}
                className="bg-primary-soft text-primary rounded-full px-3 py-1 text-base font-semibold"
              >
                {c}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {facts.length > 0 ? (
        <div className="bg-pakka-soft mt-4 rounded-2xl p-4">
          <p className="text-pakka flex items-center gap-2 text-lg font-bold">
            <CheckIcon className="size-6" />
            {m.addedToCase}
          </p>
          <ul className="mt-2 space-y-3">
            {facts.map(({ key, fact }) => (
              <li key={key}>
                <p className="text-lg">
                  <span className="text-ink-soft">{factLabel(key, lang)}: </span>
                  <span className="font-semibold">{formatFactValue(key, fact.value, lang)}</span>
                </p>
                {fact.status === "heard" ? (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-ink-soft text-base">{m.isThisRight}</span>
                    <button
                      type="button"
                      disabled={p.answering}
                      onClick={() => p.onConfirm(key, "yes")}
                      className="press bg-pakka min-h-12 rounded-xl px-5 text-lg font-bold text-white disabled:opacity-60"
                    >
                      {m.yes}
                    </button>
                    <button
                      type="button"
                      disabled={p.answering}
                      onClick={() => p.onConfirm(key, "no")}
                      className="press bg-nahi-soft min-h-12 rounded-xl px-5 text-lg font-bold disabled:opacity-60"
                    >
                      {m.no}
                    </button>
                  </div>
                ) : (
                  <p className="text-ink-soft text-base">
                    {fact.status === "confirmed" ? m.factConfirmed : m.factConflicting}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="border-line mt-4 border-t pt-3">
        <p className="text-ink-soft text-base">{m.gawahHash}</p>
        <p className="font-mono text-base break-all">
          {fullHash ? w.sha256 : `${w.sha256.slice(0, 16)}…`}
        </p>
        <button
          type="button"
          onClick={() => setFullHash(!fullHash)}
          aria-expanded={fullHash}
          className="text-primary min-h-12 text-base font-semibold underline underline-offset-4"
        >
          {fullHash ? m.gawahHashHide : m.gawahHashShow}
        </button>
        <p className="text-ink-soft text-base">
          {w.audioIsSample ? m.gawahSample : m.gawahHashNote}
        </p>
      </div>
    </article>
  );
}
