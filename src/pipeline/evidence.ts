import { createHash } from "node:crypto";
import { caseNow, type CaseState, type DiaryEntry, type WitnessRecord } from "@/domain/caseState";
import type { DomainEventInput } from "@/domain/events";
import type { Language } from "@/domain/language";
import { reduceCase } from "@/domain/reducer";
import { extractFacts } from "@/extraction/extract";
import { redactSensitive } from "@/extraction/redact";
import { extractWitness } from "@/extraction/witness";
import { fromSpeechLocale } from "@/providers/speechLanguage";
import type { AudioInput, SttErrorKind } from "@/providers/stt";
import type { FactChange } from "@/reply/compose";
import { evaluate } from "@/rules/evaluate";
import type { Evaluation } from "@/rules/types";
import { applyAll, factChanges, nextId } from "./changes";
import { providersFor, type PipelineDeps } from "./deps";

type Heard = { text: string; language: Language; fixtureId?: string };
type NoSpeech = { ok: false; reason: "no_speech"; sttError: SttErrorKind; message: string };
type NoRecording = { ok: false; reason: "no_recording" };

async function hear(
  deps: PipelineDeps,
  state: CaseState,
  input: { text?: string; audio?: AudioInput; language?: Language },
  fixtureKey: string,
): Promise<Heard | NoSpeech> {
  const typed = input.text?.trim();
  if (typed) return { text: typed, language: input.language ?? fromSpeechLocale(null, typed) };
  const stt = await providersFor(deps, state).stt.transcribe(input.audio ?? null, {
    ...(input.language ? { language: input.language } : {}),
    ...(state.isDemo ? { fixtureKey } : {}),
  });
  if (!stt.ok)
    return { ok: false, reason: "no_speech", sttError: stt.error.kind, message: stt.error.message };
  return {
    text: stt.text,
    language: stt.language,
    ...(stt.fixtureId ? { fixtureId: stt.fixtureId } : {}),
  };
}

export type EvidenceOutcome<T> = {
  ok: true;
  record: T;
  state: CaseState;
  evaluation: Evaluation;
  factsChanged: FactChange[];
};

export type WitnessInput = {
  caseId: string;
  /** The original recording, hashed as received and never edited. Only a demo case may omit it. */
  audio?: AudioInput;
  durationSec: number;
  /** When the browser transcribed it itself. */
  text?: string;
  language?: Language;
};

/** Gawah: a bystander's recording becomes a hashed, timestamped evidence note. */
export async function runWitness(
  deps: PipelineDeps,
  input: WitnessInput,
): Promise<EvidenceOutcome<WitnessRecord> | NoSpeech | NoRecording> {
  const before = reduceCase(input.caseId, deps.store.load(input.caseId));
  if (!input.audio && !before.isDemo) return { ok: false, reason: "no_recording" };
  const now = caseNow(before, deps.realNow());
  const witnessId = nextId("w", before.witnesses.length);
  const fixtureKey = `witness:${before.witnesses.length}`;
  const heard = await hear(deps, before, input, fixtureKey);
  if ("ok" in heard) return heard;
  const durationSec = input.audio
    ? input.durationSec
    : (deps.fixtures.transcripts.get(fixtureKey)?.durationSec ?? input.durationSec);
  // The demo has no microphone recording: its bundled sample is what gets fingerprinted.
  const hashed = input.audio?.bytes ?? new TextEncoder().encode(heard.text);

  const transcript = redactSensitive(heard.text).text;
  const extracted = await extractWitness(providersFor(deps, before).llm, {
    transcript,
    ...(heard.fixtureId ? { fixtureKey: `witness:${heard.fixtureId}` } : {}),
  });
  const at = now.toISOString();
  const events: DomainEventInput[] = [
    {
      type: "WitnessRecorded",
      at,
      payload: {
        witnessId,
        recordedAt: at,
        durationSec,
        sha256: createHash("sha256").update(hashed).digest("hex"),
        ...(input.audio ? {} : { audioIsSample: true }),
        language: heard.language,
        // If the LLM is down the recording and its words are still kept.
        transcript: extracted.ok ? extracted.output.transcriptClean || transcript : transcript,
        translationEn: extracted.ok ? extracted.output.translationEn : "",
        event: extracted.ok ? extracted.output.event : null,
        vehicle: extracted.ok
          ? extracted.output.vehicle
          : {
              type: null,
              colour: null,
              make: null,
              numberPartial: null,
              direction: null,
              speedImpression: null,
            },
        witnessDetails: extracted.ok
          ? extracted.output.witnessDetails
          : { nameIfGiven: null, phoneIfGiven: null, role: null },
      },
    },
  ];
  if (extracted.ok && extracted.patches.length > 0) {
    events.push({
      type: "FactsPatched",
      at,
      payload: {
        turnId: witnessId,
        source: "witness",
        patches: extracted.patches,
        userSaidUnknown: [],
      },
    });
  }

  deps.store.append(input.caseId, events);
  const after = applyAll(before, events);
  const record = after.witnesses[after.witnesses.length - 1];
  if (!record) throw new Error("witness was not recorded");
  return {
    ok: true,
    record,
    state: after,
    evaluation: evaluate(after, now),
    factsChanged: factChanges(before, after),
  };
}

export type DiaryInput = { caseId: string; text?: string; audio?: AudioInput; language?: Language };

/** Kagaz diary: a spoken note becomes a dated entry, and any facts in it update the case. */
export async function runDiary(
  deps: PipelineDeps,
  input: DiaryInput,
): Promise<EvidenceOutcome<DiaryEntry> | NoSpeech> {
  const before = reduceCase(input.caseId, deps.store.load(input.caseId));
  const now = caseNow(before, deps.realNow());
  const entryId = nextId("d", before.diary.length);
  const heard = await hear(deps, before, input, `diary:${before.diary.length}`);
  if ("ok" in heard) return heard;

  const text = redactSensitive(heard.text).text;
  const extraction = await extractFacts(providersFor(deps, before).llm, {
    utterance: text,
    state: before,
    now,
    turnId: entryId,
    ...(heard.fixtureId ? { fixtureKey: `extract:${heard.fixtureId}` } : {}),
  });
  const at = now.toISOString();
  const events: DomainEventInput[] = [
    {
      type: "DiaryNoted",
      at,
      payload: { entryId, text, language: extraction.ok ? extraction.language : heard.language },
    },
  ];
  if (extraction.ok && extraction.patches.length > 0) {
    events.push({
      type: "FactsPatched",
      at,
      payload: {
        turnId: entryId,
        source: "diary",
        patches: extraction.patches,
        userSaidUnknown: [],
      },
    });
  }

  deps.store.append(input.caseId, events);
  const after = applyAll(before, events);
  const record = after.diary[after.diary.length - 1];
  if (!record) throw new Error("diary entry was not recorded");
  return {
    ok: true,
    record,
    state: after,
    evaluation: evaluate(after, now),
    factsChanged: factChanges(before, after),
  };
}
