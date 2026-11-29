import { z } from "zod";
import { FactKey, FactSource, parseFactValue } from "./facts";
import { Language } from "./language";

const IsoDateTime = z.iso.datetime({ offset: true });
const Id = z.string().min(1).max(100);

/** How a user turn arrived: spoken, typed, a Haan/Nahi tap, or replayed from the demo. */
export const INPUT_MODES = ["voice", "text", "flow", "tap", "demo"] as const;
export type InputMode = (typeof INPUT_MODES)[number];

/** One fact claimed in one utterance, with the exact words it came from. */
export const FactPatch = z
  .object({
    key: FactKey,
    value: z.unknown(),
    confidence: z.number().min(0).max(1),
    quote: z.string().trim().min(1).max(500),
    contradicts: FactKey.optional(),
    /** The user tapped Haan/Nahi or chose an option: no confirmation needed. */
    explicit: z.boolean().optional(),
  })
  .superRefine((patch, ctx) => {
    if (parseFactValue(patch.key, patch.value) === null) {
      ctx.addIssue({ code: "custom", message: `invalid value for ${patch.key}`, path: ["value"] });
    }
  });
export type FactPatch = z.infer<typeof FactPatch>;

export const DOCUMENT_KINDS = [
  "hit_and_run_form_i",
  "hit_and_run_form_iv_note",
  "pmsby_checklist",
  "cpa_claim_letter",
  "legal_aid_summary",
] as const;

const CaseCreated = z.object({
  type: z.literal("CaseCreated"),
  at: IsoDateTime,
  payload: z.object({
    preferredLanguage: Language.optional(),
    isDemo: z.boolean().default(false),
    /** Demo cases run on story time: case time = real time + this offset. */
    clockOffsetMs: z.number().int().default(0),
  }),
});

const TurnRecorded = z.object({
  type: z.literal("TurnRecorded"),
  at: IsoDateTime,
  payload: z.object({
    turnId: Id,
    role: z.enum(["user", "saathi"]),
    /** Already redacted: sensitive numbers never reach the event log unmasked. */
    text: z.string().max(5000),
    language: Language,
    inputMode: z.enum(INPUT_MODES).optional(),
    /** On saathi turns: the one question this turn asked. */
    askedFactKey: FactKey.optional(),
    isConfirmation: z.boolean().optional(),
  }),
});

const FactsPatched = z.object({
  type: z.literal("FactsPatched"),
  at: IsoDateTime,
  payload: z.object({
    turnId: Id,
    source: FactSource,
    patches: z.array(FactPatch).max(40),
    userSaidUnknown: z.array(FactKey).default([]),
  }),
});

const FactConfirmed = z.object({
  type: z.literal("FactConfirmed"),
  at: IsoDateTime,
  payload: z
    .object({ key: FactKey, value: z.unknown(), turnId: Id.optional() })
    .refine((p) => parseFactValue(p.key, p.value) !== null, "invalid value for key"),
});

const FactRejected = z.object({
  type: z.literal("FactRejected"),
  at: IsoDateTime,
  payload: z
    .object({ key: FactKey, value: z.unknown(), turnId: Id.optional() })
    .refine((p) => parseFactValue(p.key, p.value) !== null, "invalid value for key"),
});

const NullableText = z.string().trim().min(1).max(300).nullable();

export const WitnessVehicle = z.object({
  type: NullableText,
  colour: NullableText,
  make: NullableText,
  numberPartial: NullableText,
  direction: NullableText,
  speedImpression: NullableText,
});

const WitnessRecorded = z.object({
  type: z.literal("WitnessRecorded"),
  at: IsoDateTime,
  payload: z.object({
    witnessId: Id,
    recordedAt: IsoDateTime,
    durationSec: z.number().nonnegative().max(3600),
    /** SHA-256 of the original audio bytes, hex. Audio is never edited. */
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    /** Demo only: there is no real recording, so the bundled sample was hashed instead. */
    audioIsSample: z.boolean().optional(),
    language: Language,
    transcript: z.string().max(10000),
    translationEn: z.string().max(10000),
    event: z.string().max(2000).nullable(),
    vehicle: WitnessVehicle,
    witnessDetails: z.object({
      nameIfGiven: NullableText,
      phoneIfGiven: NullableText,
      role: NullableText,
    }),
  }),
});

const DiaryNoted = z.object({
  type: z.literal("DiaryNoted"),
  at: IsoDateTime,
  payload: z.object({
    entryId: Id,
    text: z.string().min(1).max(5000),
    language: Language,
  }),
});

const DocumentGenerated = z.object({
  type: z.literal("DocumentGenerated"),
  at: IsoDateTime,
  payload: z.object({
    documentId: Id,
    kind: z.enum(DOCUMENT_KINDS),
  }),
});

/** Everything that can happen to a case. CaseState is derived from these alone. */
export const DomainEvent = z.discriminatedUnion("type", [
  CaseCreated,
  TurnRecorded,
  FactsPatched,
  FactConfirmed,
  FactRejected,
  WitnessRecorded,
  DiaryNoted,
  DocumentGenerated,
]);
export type DomainEvent = z.infer<typeof DomainEvent>;
export type DomainEventInput = z.input<typeof DomainEvent>;
export type EventType = DomainEvent["type"];
export type EventOf<T extends EventType> = Extract<DomainEvent, { type: T }>;

/** An event as stored: the domain event plus its identity and position in the log. */
export const StoredEvent = z.intersection(
  DomainEvent,
  z.object({ id: Id, caseId: Id, seq: z.number().int().positive() }),
);
export type StoredEvent = z.infer<typeof StoredEvent>;
