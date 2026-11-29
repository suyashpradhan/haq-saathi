import type { CaseState } from "@/domain/caseState";
import type { DomainEventInput } from "@/domain/events";
import type { FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import type { DistressLevel } from "@/extraction/schema";
import type { AnswerKind } from "@/planner/askability";
import { nextQuestion, type ReasonCode } from "@/planner/next";
import type { Providers } from "@/providers";
import type { TtsResult } from "@/providers/tts";
import {
  buildReplyContext,
  composeReply,
  questionText,
  type FactChange,
  type Reply,
} from "@/reply/compose";
import { evaluate } from "@/rules/evaluate";
import type { Evaluation } from "@/rules/types";
import { applyAll, nextId } from "./changes";

export type QuestionView = {
  factKey: FactKey;
  text: string;
  answerKind: AnswerKind;
  isConfirmation: boolean;
  reasonCode: ReasonCode;
};

export type Outcome = {
  caseId: string;
  state: CaseState;
  evaluation: Evaluation;
  factsChanged: FactChange[];
  question: QuestionView | null;
  reply: Reply & { language: Language };
  tts: TtsResult;
  /** Live services that failed this turn and were replaced by a fallback, for the mode chip. */
  fallbacks: Fallback[];
};

export type Fallback = "llm" | "voice";

export const DEFAULT_LANGUAGE: Language = "hinglish";

/**
 * The second half of every turn (CLAUDE.md section 8): rules, planner, reply,
 * the saathi's turn in the log, and the voice. Money and deadlines come only
 * from evaluate(); the LLM just phrases what it is given.
 */
export async function planAndReply(args: {
  providers: Providers;
  before: CaseState;
  /** Before, with this turn's user events applied (not yet stored). */
  after: CaseState;
  now: Date;
  changes: FactChange[];
  distressLevel: DistressLevel;
  understood: boolean;
  fixtureId?: string;
  /** What is left of the turn's time budget for phrasing the reply. */
  replyTimeoutMs?: number;
}): Promise<{
  saathiEvent: DomainEventInput;
  outcome: Omit<Outcome, "caseId" | "tts" | "state" | "fallbacks"> & { stateAfter: CaseState };
}> {
  const { after, now } = args;
  const evaluationBefore = evaluate(args.before, now);
  const evaluation = evaluate(after, now);
  const planned = nextQuestion(evaluation, after);
  const language = after.preferredLanguage ?? DEFAULT_LANGUAGE;

  const ctx = buildReplyContext({
    language,
    distressLevel: args.distressLevel,
    understood: args.understood,
    changes: args.changes,
    evaluation,
    question: planned,
    previousTopAction:
      args.before.turns.length > 0 ? (evaluationBefore.actions[0]?.id ?? null) : null,
  });
  const reply = await composeReply(
    args.providers.llm,
    ctx,
    args.fixtureId ? `reply:${args.fixtureId}:${planned?.factKey ?? "none"}` : undefined,
    args.replyTimeoutMs,
  );

  const saathiTurns = after.turns.filter((t) => t.role === "saathi").length;
  const saathiEvent: DomainEventInput = {
    type: "TurnRecorded",
    at: now.toISOString(),
    payload: {
      turnId: nextId("s", saathiTurns),
      role: "saathi",
      text: reply.display,
      language,
      ...(planned ? { askedFactKey: planned.factKey, isConfirmation: planned.isConfirmation } : {}),
    },
  };

  return {
    saathiEvent,
    outcome: {
      stateAfter: applyAll(after, [saathiEvent]),
      evaluation,
      factsChanged: args.changes,
      question: planned
        ? {
            factKey: planned.factKey,
            text: questionText(planned, language),
            answerKind: planned.answerKind,
            isConfirmation: planned.isConfirmation,
            reasonCode: planned.reasonCode,
          }
        : null,
      reply: { ...reply, language },
    },
  };
}

/** Stores the turn's events in one all-or-nothing append, then speaks the reply. */
export async function commit(
  store: { append(caseId: string, events: readonly DomainEventInput[]): unknown },
  providers: Providers,
  caseId: string,
  events: DomainEventInput[],
  planned: Awaited<ReturnType<typeof planAndReply>>,
): Promise<Outcome> {
  store.append(caseId, [...events, planned.saathiEvent]);
  const { stateAfter, ...rest } = planned.outcome;
  const tts = await providers.tts.speak(rest.reply.speech, rest.reply.language);
  const fallbacks: Fallback[] = tts.kind === "browser" && tts.reason ? ["voice"] : [];
  return { caseId, state: stateAfter, ...rest, tts, fallbacks };
}
