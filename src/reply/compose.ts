import { z } from "zod";
import type { FactKey, FactSource, FactStatus } from "@/domain/facts";
import type { Language } from "@/domain/language";
import type { DistressLevel } from "@/extraction/schema";
import type { NextQuestion, ReasonCode } from "@/planner/next";
import type { LLM } from "@/providers/llm";
import { FACT_LABELS } from "@/rules/labels";
import { formatInr, formatInrShort } from "@/rules/money";
import type { ActionId, Evaluation } from "@/rules/types";
import { REPLY_SYSTEM } from "./prompts";
import { confirmationText, QUESTION_TEXT } from "./questions";
import {
  ACTION_LINES,
  GENTLE,
  NOT_UNDERSTOOD,
  NOTHING_TO_ASK,
  timeLeftText,
  UNDERSTOOD,
} from "./templates";

export type FactChange = {
  key: FactKey;
  value: unknown;
  status: FactStatus;
  confidence: number;
  quote: string;
  source: FactSource;
};

export type ReplyContext = {
  language: Language;
  distressLevel: DistressLevel;
  /** False when extraction failed twice: we keep the words and ask again, simpler. */
  understood: boolean;
  whatWeUnderstood: { fact: string; value: string; quote: string }[];
  urgentAction: { id: ActionId; text: string; timeLeft: string | null } | null;
  nextQuestion: {
    factKey: FactKey;
    text: string;
    isConfirmation: boolean;
    whyItMatters: string;
  } | null;
  lockedNumbers: string[];
};

export type Reply = { speech: string; display: string; source: "llm" | "template" };

const WHY: Record<ReasonCode, string> = {
  confirm_low_confidence: "We heard this but are not sure, and it changes the money.",
  confirm_conflict: "Two different answers were heard.",
  protect_deadline: "A running deadline depends on this.",
  unlock_money: "This decides which compensation applies.",
  case_detail: "It is needed for the claim papers.",
};

const MAX_UNDERSTOOD = 3;
/** Spoken aloud: the prompt asks for under 45 words; anything far longer is rejected. */
const MAX_SPOKEN_WORDS = 70;

function istLabel(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 330 * 60 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  const month = d.toLocaleString("en-IN", { month: "short", timeZone: "UTC" });
  return `${hh}:${mm}, ${d.getUTCDate()} ${month}`;
}

/** A fact value as a person reads it. */
export function displayValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return istLabel(value);
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>)
      .filter((v) => typeof v === "string")
      .join(", ");
  }
  return String(value);
}

export function questionText(q: NextQuestion, language: Language): string {
  if (q.isConfirmation && q.heard) {
    return confirmationText(language, q.heard.quote, q.heard.previous?.quote);
  }
  return QUESTION_TEXT[q.factKey][language];
}

export type ReplyContextInput = {
  language: Language;
  distressLevel: DistressLevel;
  understood: boolean;
  changes: FactChange[];
  evaluation: Evaluation;
  question: NextQuestion | null;
  /** The urgent action already spoken last turn is not repeated. */
  previousTopAction: ActionId | null;
};

export function buildReplyContext(input: ReplyContextInput): ReplyContext {
  const { evaluation, language } = input;
  const top = evaluation.actions[0];
  let urgentAction: ReplyContext["urgentAction"] = null;
  if (top && top.id !== input.previousTopAction) {
    const clock = top.clockId ? evaluation.clocks.find((c) => c.id === top.clockId) : undefined;
    urgentAction = {
      id: top.id,
      text: top.text.en,
      timeLeft: clock ? timeLeftText(clock.msRemaining, language) : null,
    };
  }

  const lockedNumbers: string[] = [];
  if (urgentAction?.timeLeft) lockedNumbers.push(`time left: ${urgentAction.timeLeft}`);
  for (const e of evaluation.entitlements) {
    if (e.status === "pakka" && e.amountMax !== null) {
      lockedNumbers.push(
        `${e.plainName.en}: up to ${formatInr(e.amountMax)} (${formatInrShort(e.amountMax, "en")})`,
      );
    }
  }

  return {
    language,
    distressLevel: input.distressLevel,
    understood: input.understood,
    whatWeUnderstood: input.changes.slice(0, MAX_UNDERSTOOD).map((c) => ({
      fact: FACT_LABELS[c.key].en,
      value: displayValue(c.value),
      quote: c.quote,
    })),
    urgentAction,
    nextQuestion: input.question
      ? {
          factKey: input.question.factKey,
          text: questionText(input.question, language),
          isConfirmation: input.question.isConfirmation,
          whyItMatters: WHY[input.question.reasonCode],
        }
      : null,
    lockedNumbers,
  };
}

/** Always available: the reply built from fixed, checked phrases. */
export function templatedReply(ctx: ReplyContext): Reply {
  const lang = ctx.language;
  const parts: string[] = [];
  if (ctx.distressLevel === "high") parts.push(GENTLE[lang]);
  if (!ctx.understood) parts.push(NOT_UNDERSTOOD[lang]);
  else if (ctx.whatWeUnderstood.length > 0) parts.push(UNDERSTOOD[lang]);
  if (ctx.urgentAction) {
    const lines = ACTION_LINES[ctx.urgentAction.id];
    parts.push(
      ctx.urgentAction.timeLeft
        ? lines.withClock[lang].replace("{clock}", ctx.urgentAction.timeLeft)
        : lines.base[lang],
    );
  }
  parts.push(ctx.nextQuestion ? ctx.nextQuestion.text : NOTHING_TO_ASK[lang]);
  const text = parts.join(" ");
  return { speech: text, display: text, source: "template" };
}

const ReplyOutput = z.object({
  speech: z.string().trim().min(1).max(500),
  display: z.string().trim().min(1).max(1000),
});

const numberTokens = (text: string) =>
  (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((t) => t.replace(/,/g, ""));

/** True when every number in the text also appears in what the model was given. */
export function onlyGivenNumbers(text: string, given: unknown): boolean {
  const allowed = new Set(numberTokens(JSON.stringify(given)));
  return numberTokens(text).every((t) => allowed.has(t));
}

/** Every number the model says must come from what we gave it (CLAUDE.md section 5.1). */
export function numbersAreLocked(reply: { speech: string; display: string }, ctx: ReplyContext) {
  return onlyGivenNumbers(`${reply.speech} ${reply.display}`, ctx);
}

export async function composeReply(
  llm: LLM,
  ctx: ReplyContext,
  fixtureKey?: string,
  timeoutMs?: number,
): Promise<Reply> {
  if (!ctx.understood) return templatedReply(ctx);
  const result = await llm.json(
    {
      task: "reply",
      system: REPLY_SYSTEM,
      user: JSON.stringify(ctx),
      maxTokens: 1_000,
      ...(fixtureKey ? { fixtureKey } : {}),
      ...(timeoutMs ? { timeoutMs } : {}),
    },
    ReplyOutput,
  );
  if (!result.ok) return templatedReply(ctx);
  const words = result.value.speech.split(/\s+/).length;
  if (words > MAX_SPOKEN_WORDS || !numbersAreLocked(result.value, ctx)) return templatedReply(ctx);
  return { ...result.value, source: "llm" };
}
