import { z } from "zod";
import { CaseStateSchema } from "@/domain/caseState";
import { INPUT_MODES } from "@/domain/events";
import { FactKey, FactSource, FactStatus } from "@/domain/facts";
import { Language } from "@/domain/language";
import { ClaimDocument } from "@/documents/types";
import { Evaluation } from "@/rules/types";

/** Every API input and output crosses a Zod schema (CLAUDE.md section 6). */

const CaseId = z.string().min(1).max(100);

export const CreateCaseRequest = z.object({
  demo: z.boolean().default(false),
  preferredLanguage: Language.optional(),
});

export const TurnRequest = z.object({
  caseId: CaseId,
  text: z.string().trim().max(2000).optional(),
  language: Language.optional(),
  inputMode: z.enum(INPUT_MODES).default("text"),
});

export const ConfirmRequest = z.object({
  caseId: CaseId,
  factKey: FactKey,
  answer: z.enum(["yes", "no"]),
});

export const TtsRequest = z.object({
  text: z.string().trim().min(1).max(2500),
  language: Language,
});

export const TranscribeFields = z.object({
  caseId: CaseId.optional(),
  language: Language.optional(),
});

export const TtsView = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("audio"), url: z.string().startsWith("/api/tts") }),
  z.object({
    mode: z.literal("browser"),
    locale: z.enum(["hi-IN", "en-IN", "kn-IN"]),
    text: z.string(),
  }),
]);
export type TtsView = z.infer<typeof TtsView>;

const FactChange = z.object({
  key: FactKey,
  value: z.unknown(),
  status: FactStatus,
  confidence: z.number().min(0).max(1),
  quote: z.string(),
  source: FactSource,
});

const QuestionView = z.object({
  factKey: FactKey,
  text: z.string().min(1),
  answerKind: z.enum(["yes_no", "choice", "open"]),
  isConfirmation: z.boolean(),
  reasonCode: z.enum([
    "confirm_low_confidence",
    "confirm_conflict",
    "protect_deadline",
    "unlock_money",
    "case_detail",
  ]),
});

const ReplyView = z.object({
  speech: z.string().min(1),
  display: z.string().min(1),
  source: z.enum(["llm", "template"]),
  language: Language,
});

export const ProviderStatusView = z.object({
  voice: z.enum(["live", "demo"]),
  llm: z.enum(["anthropic", "openai", "sarvam", "fixture"]),
  stt: z.enum(["sarvam", "browser", "fixture"]),
  tts: z.enum(["sarvam", "browser", "fixture"]),
  notes: z.array(z.string()),
});

export const CaseResponse = z.object({
  caseId: CaseId,
  state: CaseStateSchema,
  evaluation: Evaluation,
  question: QuestionView.nullable(),
  mode: ProviderStatusView,
});

export const CreateCaseResponse = CaseResponse.extend({
  greeting: z.object({ speech: z.string(), display: z.string(), language: Language }),
  tts: TtsView,
});

export const TurnResponse = CaseResponse.extend({
  turnId: z.string(),
  transcript: z
    .object({
      text: z.string(),
      language: Language,
      redactions: z.array(
        z.object({ kind: z.enum(["aadhaar", "card", "account"]), count: z.number() }),
      ),
    })
    .nullable(),
  factsChanged: z.array(FactChange),
  reply: ReplyView,
  tts: TtsView,
  /** Live services that failed this turn; the page shows a fallback chip. */
  fallbacks: z.array(z.enum(["llm", "voice"])).default([]),
});

export const TurnProgressEvent = z.discriminatedUnion("stage", [
  z.object({ type: z.literal("progress"), stage: z.literal("heard"), text: z.string(), language: Language }),
  z.object({
    type: z.literal("progress"),
    stage: z.literal("understood"),
    factsChanged: z.number().int().nonnegative(),
  }),
]);

export const StreamResultLine = z.object({
  type: z.literal("result"),
  status: z.number().int(),
  body: z.unknown(),
});

export const TranscribeResponse = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    text: z.string(),
    language: Language,
    confidence: z.number().min(0).max(1),
    provider: z.string(),
  }),
  z.object({
    ok: z.literal(false),
    /** "browser": no speech service here, use the browser's own recognition. */
    fallback: z.enum(["browser", "retry"]),
    message: z.string(),
  }),
]);

export const EvidenceFields = z.object({
  caseId: CaseId,
  text: z.string().trim().max(5000).optional(),
  language: Language.optional(),
});

export const WitnessFields = EvidenceFields.extend({
  durationSec: z.coerce.number().nonnegative().max(3600).default(0),
});

export const EvidenceResponse = CaseResponse.extend({
  recordId: z.string(),
  factsChanged: z.array(FactChange),
});

export const SummaryRequest = z.object({ caseId: CaseId, language: Language.optional() });

const SummaryView = z.object({
  spoken: z.string().min(1),
  printable: z.string().min(1),
  language: Language,
  source: z.enum(["llm", "template"]),
});

export const SummaryResponse = z.object({ summary: SummaryView, tts: TtsView });

export const DocumentsRequest = SummaryRequest.extend({
  uiLanguage: z.enum(["hi", "en"]).default("hi"),
});

export const DocumentsResponse = CaseResponse.extend({
  documents: z.array(ClaimDocument),
  summary: SummaryView,
  tts: TtsView,
  shareText: z.string(),
});

export const ErrorResponse = z.object({ error: z.string(), message: z.string() });
