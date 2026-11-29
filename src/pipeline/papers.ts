import { caseNow, type CaseState } from "@/domain/caseState";
import type { DomainEventInput } from "@/domain/events";
import type { Language } from "@/domain/language";
import { reduceCase } from "@/domain/reducer";
import { buildClaimPack, summarize, type CaseSummary, type ClaimDocument } from "@/documents";
import type { TtsResult } from "@/providers/tts";
import { evaluate } from "@/rules/evaluate";
import type { Evaluation } from "@/rules/types";
import { providersFor, type PipelineDeps } from "./deps";
import { DEFAULT_LANGUAGE } from "./respond";

/** Demo answers are cached per point in the story: turns, witnesses, diary notes so far. */
export function summaryFixtureKey(state: CaseState): string {
  const turns = state.turns.filter((t) => t.inputMode === "demo").length;
  return `summary:${turns}-${state.witnesses.length}-${state.diary.length}`;
}

type Summarised = {
  state: CaseState;
  evaluation: Evaluation;
  summary: CaseSummary;
  tts: TtsResult;
};

async function summariseCase(
  deps: PipelineDeps,
  caseId: string,
  language?: Language,
): Promise<Summarised & { now: Date }> {
  const state = reduceCase(caseId, deps.store.load(caseId));
  const now = caseNow(state, deps.realNow());
  const evaluation = evaluate(state, now);
  const providers = providersFor(deps, state);
  const summary = await summarize(providers.llm, {
    state,
    evaluation,
    language: language ?? state.preferredLanguage ?? DEFAULT_LANGUAGE,
    ...(state.isDemo ? { fixtureKey: summaryFixtureKey(state) } : {}),
  });
  const tts = await providers.tts.speak(summary.spoken, summary.language);
  return { state, evaluation, summary, tts, now };
}

/** "Poori baat suniye": the whole case, read back in the family's language. */
export async function runSummary(
  deps: PipelineDeps,
  input: { caseId: string; language?: Language },
): Promise<Summarised> {
  const made = await summariseCase(deps, input.caseId, input.language);
  return { state: made.state, evaluation: made.evaluation, summary: made.summary, tts: made.tts };
}

/** The claim pack. Each paper made is logged, so the case shows what was handed over and when. */
export async function runClaimPack(
  deps: PipelineDeps,
  input: { caseId: string; language?: Language },
): Promise<Summarised & { documents: ClaimDocument[] }> {
  const made = await summariseCase(deps, input.caseId, input.language);
  const documents = buildClaimPack(made.state, made.evaluation, made.summary);
  const at = made.now.toISOString();
  const base = made.state.documents.length;
  const events: DomainEventInput[] = documents.map((doc, i) => ({
    type: "DocumentGenerated",
    at,
    payload: { documentId: `p${base + i + 1}`, kind: doc.kind },
  }));
  deps.store.append(input.caseId, events);
  const state = reduceCase(input.caseId, deps.store.load(input.caseId));
  return { ...made, state, documents };
}
