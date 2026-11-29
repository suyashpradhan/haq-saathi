import { z } from "zod";
import type { WitnessVehicle } from "./events";
import { DOCUMENT_KINDS, INPUT_MODES, type InputMode } from "./events";
import { FactKey, FactSchema, type FactMap } from "./facts";
import { Language } from "./language";

export type Turn = {
  turnId: string;
  role: "user" | "saathi";
  text: string;
  language: Language;
  at: string;
  askedFactKey?: FactKey;
  isConfirmation?: boolean;
  inputMode?: InputMode;
};

export type PendingQuestion = { factKey: FactKey; isConfirmation: boolean; turnId: string };

export type WitnessRecord = {
  witnessId: string;
  recordedAt: string;
  durationSec: number;
  sha256: string;
  audioIsSample?: boolean;
  language: Language;
  transcript: string;
  translationEn: string;
  event: string | null;
  vehicle: z.infer<typeof WitnessVehicle>;
  witnessDetails: { nameIfGiven: string | null; phoneIfGiven: string | null; role: string | null };
};

export type DiaryEntry = { entryId: string; text: string; language: Language; at: string };

export type DocumentRecord = {
  documentId: string;
  kind: (typeof DOCUMENT_KINDS)[number];
  at: string;
};

export type CaseState = {
  caseId: string;
  createdAt: string | null;
  isDemo: boolean;
  /** Case time = real time + this offset. Non-zero only for demo cases. */
  clockOffsetMs: number;
  /** Language to reply in: the stated preference, else the language last spoken. */
  preferredLanguage: Language | null;
  facts: FactMap;
  /** Facts the user said they do not know ("nahi pata"), with when they said it. */
  saidUnknown: { [K in FactKey]?: string };
  turns: Turn[];
  pendingQuestion: PendingQuestion | null;
  witnesses: WitnessRecord[];
  diary: DiaryEntry[];
  documents: DocumentRecord[];
  eventCount: number;
  updatedAt: string | null;
};

export function emptyCaseState(caseId: string): CaseState {
  return {
    caseId,
    createdAt: null,
    isDemo: false,
    clockOffsetMs: 0,
    preferredLanguage: null,
    facts: {},
    saidUnknown: {},
    turns: [],
    pendingQuestion: null,
    witnesses: [],
    diary: [],
    documents: [],
    eventCount: 0,
    updatedAt: null,
  };
}

const IsoDateTime = z.iso.datetime({ offset: true });

/** Runtime check for CaseState crossing an API boundary. */
export const CaseStateSchema = z.object({
  caseId: z.string().min(1),
  createdAt: IsoDateTime.nullable(),
  isDemo: z.boolean(),
  clockOffsetMs: z.number().int(),
  preferredLanguage: Language.nullable(),
  facts: z.partialRecord(FactKey, FactSchema),
  saidUnknown: z.partialRecord(FactKey, IsoDateTime),
  turns: z.array(
    z.object({
      turnId: z.string(),
      role: z.enum(["user", "saathi"]),
      text: z.string(),
      language: Language,
      at: IsoDateTime,
      askedFactKey: FactKey.optional(),
      isConfirmation: z.boolean().optional(),
      inputMode: z.enum(INPUT_MODES).optional(),
    }),
  ),
  pendingQuestion: z
    .object({ factKey: FactKey, isConfirmation: z.boolean(), turnId: z.string() })
    .nullable(),
  witnesses: z.array(z.looseObject({ witnessId: z.string(), sha256: z.string() })),
  diary: z.array(
    z.object({ entryId: z.string(), text: z.string(), language: Language, at: IsoDateTime }),
  ),
  documents: z.array(
    z.object({ documentId: z.string(), kind: z.enum(DOCUMENT_KINDS), at: IsoDateTime }),
  ),
  eventCount: z.number().int().nonnegative(),
  updatedAt: IsoDateTime.nullable(),
});

/** The case's own "now": real time, shifted onto story time for demo cases. */
export function caseNow(state: Pick<CaseState, "clockOffsetMs">, realNow: Date): Date {
  return new Date(realNow.getTime() + state.clockOffsetMs);
}
