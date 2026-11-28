import { caseNow, type CaseState } from "@/domain/caseState";
import type { Language } from "@/domain/language";
import { reduceCase } from "@/domain/reducer";
import { nextQuestion } from "@/planner/next";
import type { TtsResult } from "@/providers/tts";
import { questionText } from "@/reply/compose";
import { GREETING } from "@/reply/templates";
import { evaluate } from "@/rules/evaluate";
import type { Evaluation } from "@/rules/types";
import { providersFor, type PipelineDeps } from "./deps";
import { DEFAULT_LANGUAGE, type QuestionView } from "./respond";

export type CaseView = {
  caseId: string;
  state: CaseState;
  evaluation: Evaluation;
  question: QuestionView | null;
};

export function viewCase(deps: PipelineDeps, caseId: string): CaseView {
  const state = reduceCase(caseId, deps.store.load(caseId));
  const evaluation = evaluate(state, caseNow(state, deps.realNow()));
  const planned = nextQuestion(evaluation, state);
  const language = state.preferredLanguage ?? DEFAULT_LANGUAGE;
  return {
    caseId,
    state,
    evaluation,
    question: planned
      ? {
          factKey: planned.factKey,
          text: questionText(planned, language),
          answerKind: planned.answerKind,
          isConfirmation: planned.isConfirmation,
          reasonCode: planned.reasonCode,
        }
      : null,
  };
}

export type CreateCaseInput = {
  preferredLanguage?: Language;
  /** Starts the bundled Ramesh story on its own clock. */
  demo?: { storyStart: Date };
};

export async function createCase(
  deps: PipelineDeps,
  input: CreateCaseInput,
): Promise<
  CaseView & { greeting: { speech: string; display: string; language: Language }; tts: TtsResult }
> {
  const realNow = deps.realNow();
  const clockOffsetMs = input.demo ? input.demo.storyStart.getTime() - realNow.getTime() : 0;
  const created = deps.store.createCase({
    at: new Date(realNow.getTime() + clockOffsetMs).toISOString(),
    isDemo: Boolean(input.demo),
    clockOffsetMs,
    ...(input.preferredLanguage ? { preferredLanguage: input.preferredLanguage } : {}),
  });
  const view = viewCase(deps, created.caseId);
  const language = view.state.preferredLanguage ?? DEFAULT_LANGUAGE;
  const text = GREETING[language];
  const tts = await providersFor(deps, view.state).tts.speak(text, language);
  return { ...view, greeting: { speech: text, display: text, language }, tts };
}
