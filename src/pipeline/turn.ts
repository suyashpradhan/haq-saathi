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

export type TurnResult =
  | ({
      ok: true;
      turnId: string;
      transcript: { text: string; language: Language; redactions: Redaction[] };
    } & Outcome)
  | { ok: false; reason: "no_speech"; sttError: SttErrorKind; message: string };

/** The core loop (CLAUDE.md section 8): words in, facts, rules, one question, a reply out. */
export async function runTurn(deps: PipelineDeps, input: TurnInput): Promise<TurnResult> {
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

  const redacted = redactSensitive(heard.text);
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
  const planned = await planAndReply({
    providers,
    before,
    after,
    now,
    changes: factChanges(before, after),
    distressLevel: extraction.ok ? extraction.distressLevel : "medium",
    understood: extraction.ok,
    ...(heard.fixtureId ? { fixtureId: heard.fixtureId } : {}),
  });
  const outcome = await commit(deps.store, providers, input.caseId, events, planned);
  return {
    ok: true,
    turnId,
    transcript: { text: redacted.text, language, redactions: redacted.redactions },
    ...outcome,
  };
}
