import { caseNow } from "@/domain/caseState";
import type { DomainEventInput, InputMode } from "@/domain/events";
import type { Language } from "@/domain/language";
import { reduceCase } from "@/domain/reducer";
import { extractFacts } from "@/extraction/extract";
import { redactSensitive, type Redaction } from "@/extraction/redact";
import { fromSpeechLocale } from "@/providers/speechLanguage";
import type { AudioInput, SttErrorKind } from "@/providers/stt";
import { applyAll, factChanges, nextId } from "./changes";
import { providersFor, type PipelineDeps } from "./deps";
import { commit, planAndReply, type Outcome } from "./respond";

export type TurnInput = {
  caseId: string;
  /** Typed text, or text the browser's own speech recognition produced. */
  text?: string;
  audio?: AudioInput;
  language?: Language;
  inputMode: InputMode;
};

/** Streamed to the page while a turn runs, so the family sees their words before the answer. */
export type TurnProgress =
  | { stage: "heard"; text: string; language: Language }
  | { stage: "understood"; factsChanged: number };

/** Target for a live turn; the reply gets what is left of it. A full answer beats a fast template. */
export const TURN_BUDGET_MS = 8_000;
/** Kept back from the budget for the voice. */
const VOICE_RESERVE_MS = 700;
/** Below this the reply model rarely answers, but a fast one still might. */
const MIN_REPLY_MS = 4_000;

export function replyTimeout(elapsedMs: number): number {
  // AbortSignal.timeout throws on a fraction, and performance.now() gives one.
  return Math.round(Math.max(MIN_REPLY_MS, TURN_BUDGET_MS - VOICE_RESERVE_MS - elapsedMs));
}

export type TurnResult =
  | ({
      ok: true;
      turnId: string;
      transcript: { text: string; language: Language; redactions: Redaction[] };
    } & Outcome)
  | { ok: false; reason: "no_speech"; sttError: SttErrorKind; message: string };

/** The core loop (CLAUDE.md section 8): words in, facts, rules, one question, a reply out. */
export async function runTurn(
  deps: PipelineDeps,
  input: TurnInput,
  onProgress: (p: TurnProgress) => void = () => undefined,
): Promise<TurnResult> {
  const started = performance.now();
  const lap = stopwatch();
  const before = reduceCase(input.caseId, deps.store.load(input.caseId));
  const now = caseNow(before, deps.realNow());
  const providers = providersFor(deps, before);
  const userTurns = before.turns.filter((t) => t.role === "user").length;
  // Taps and typed lines in a demo do not use up the bundled story's next line.
  const demoTurns = before.turns.filter((t) => t.inputMode === "demo").length;

  let heard: { text: string; language: Language; fixtureId?: string };
  const typed = input.text?.trim();
  if (typed) {
    heard = { text: typed, language: input.language ?? fromSpeechLocale(null, typed) };
  } else {
    const stt = await providers.stt.transcribe(input.audio ?? null, {
      ...(input.language ? { language: input.language } : {}),
      ...(before.isDemo ? { fixtureKey: `turn:${demoTurns}` } : {}),
    });
    if (!stt.ok) {
      return {
        ok: false,
        reason: "no_speech",
        sttError: stt.error.kind,
        message: stt.error.message,
      };
    }
    heard = {
      text: stt.text,
      language: stt.language,
      ...(stt.fixtureId ? { fixtureId: stt.fixtureId } : {}),
    };
  }

  const sttMs = lap();
  const redacted = redactSensitive(heard.text);
  onProgress({ stage: "heard", text: redacted.text, language: heard.language });
  const turnId = nextId("u", userTurns);
  const extraction = await extractFacts(providers.llm, {
    utterance: redacted.text,
    state: before,
    now,
    turnId,
    ...(heard.fixtureId ? { fixtureKey: `extract:${heard.fixtureId}` } : {}),
  });
  const language = extraction.ok ? extraction.language : heard.language;

  const events: DomainEventInput[] = [
    {
      type: "TurnRecorded",
      at: now.toISOString(),
      payload: { turnId, role: "user", text: redacted.text, language, inputMode: input.inputMode },
    },
  ];
  if (extraction.ok && (extraction.patches.length > 0 || extraction.userSaidUnknown.length > 0)) {
    events.push({
      type: "FactsPatched",
      at: now.toISOString(),
      payload: {
        turnId,
        source: "user",
        patches: extraction.patches,
        userSaidUnknown: extraction.userSaidUnknown,
      },
    });
  }

  const after = applyAll(before, events);
  const changes = factChanges(before, after);
  const extractMs = lap();
  onProgress({ stage: "understood", factsChanged: changes.length });
  const planned = await planAndReply({
    providers,
    before,
    after,
    now,
    changes,
    distressLevel: extraction.ok ? extraction.distressLevel : "medium",
    understood: extraction.ok,
    ...(heard.fixtureId ? { fixtureId: heard.fixtureId } : {}),
    replyTimeoutMs: replyTimeout(performance.now() - started),
  });
  const replyMs = lap();
  const outcome = await commit(deps.store, providers, input.caseId, events, planned);
  const fallbacks = [
    ...(extraction.ok || providers.llm.name === "fixture" ? [] : (["llm"] as const)),
    ...outcome.fallbacks,
  ];
  if (!before.isDemo) {
    console.info(
      "[turn]",
      JSON.stringify({
        llm: providers.llm.name,
        stt: typed ? "text" : providers.stt.name,
        sttMs,
        extractMs,
        replyMs,
        ttsMs: lap(),
        totalMs: Math.round(performance.now() - started),
        replyFrom: outcome.reply.source,
      }),
    );
  }
  return {
    ok: true,
    turnId,
    transcript: { text: redacted.text, language, redactions: redacted.redactions },
    ...outcome,
    fallbacks,
  };
}

/** Milliseconds since the last call (or since it was made). */
function stopwatch(): () => number {
  let last = performance.now();
  return () => {
    const now = performance.now();
    const ms = Math.round(now - last);
    last = now;
    return ms;
  };
}
