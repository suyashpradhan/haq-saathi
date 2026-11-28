import { z } from "zod";
import { Language } from "./language";

/** Every fact the extractor may produce (docs/PROMPTS.md, EXTRACTOR). */
export const FACT_KEYS = [
  "accidentTime",
  "hospitalAdmissionTime",
  "accidentPlace",
  "victimName",
  "victimAge",
  "victimRole",
  "victimVehicleType",
  "victimIsRegisteredOwner",
  "victimHasValidLicence",
  "offendingVehicleIdentified",
  "offendingVehicleDescription",
  "offendingVehicleNumber",
  "injurySeverity",
  "permanentDisabilityKnown",
  "hospitalName",
  "hospitalIsDesignated",
  "firFiled",
  "firNumber",
  "policeStation",
  "policeConfirmationDone",
  "victimHasBankAccount",
  "pmsbyDebitSeen",
  "victimVehicleInsured",
  "reporterRelation",
  "preferredLanguage",
] as const;
export const FactKey = z.enum(FACT_KEYS);
export type FactKey = z.infer<typeof FactKey>;

/** Below this, a heard fact that changes money must be confirmed (Haan/Nahi) first. */
export const CONFIDENCE_THRESHOLD = 0.7;

/** Two times this close are the same moment told twice ("9:40" vs "9:45"), not a contradiction. */
export const TIME_TOLERANCE_MS = 30 * 60 * 1000;

/** ISO datetime with an offset. Seconds are optional on input ("21:40+05:30"). */
const IsoDateTime = z
  .string()
  .trim()
  .transform((s) => s.replace(/T(\d{2}:\d{2})(?=[Z+-])/, "T$1:00"))
  .pipe(z.iso.datetime({ offset: true }));

const ShortText = z.string().trim().min(1).max(200);

/** Vehicle numbers are stored without spaces or dashes, upper case; "*" marks unknown characters. */
const VehicleNumber = z
  .string()
  .transform((s) => s.toUpperCase().replace(/[\s.-]/g, ""))
  .pipe(z.string().regex(/^[A-Z0-9*]{1,12}$/));

const Place = z
  .object({
    city: ShortText.optional(),
    area: ShortText.optional(),
    state: ShortText.optional(),
  })
  .refine((p) => Boolean(p.city ?? p.area ?? p.state), "place needs at least one part");

export const VICTIM_ROLES = ["driver", "pillion", "passenger", "pedestrian", "cyclist"] as const;
export const VEHICLE_TYPES = [
  "two_wheeler",
  "car",
  "auto",
  "truck",
  "bus",
  "bicycle",
  "none",
] as const;
export const IDENTIFIED = ["yes", "no", "partial"] as const;
export const SEVERITIES = ["minor", "grievous", "life_threatening", "death"] as const;
export const DISABILITY = ["yes", "no", "unknown_yet"] as const;

export const FACT_VALUE_SCHEMAS = {
  accidentTime: IsoDateTime,
  hospitalAdmissionTime: IsoDateTime,
  accidentPlace: Place,
  victimName: ShortText,
  victimAge: z.number().int().min(0).max(120),
  victimRole: z.enum(VICTIM_ROLES),
  victimVehicleType: z.enum(VEHICLE_TYPES),
  victimIsRegisteredOwner: z.boolean(),
  victimHasValidLicence: z.boolean(),
  offendingVehicleIdentified: z.enum(IDENTIFIED),
  offendingVehicleDescription: ShortText,
  offendingVehicleNumber: VehicleNumber,
  injurySeverity: z.enum(SEVERITIES),
  permanentDisabilityKnown: z.enum(DISABILITY),
  hospitalName: ShortText,
  hospitalIsDesignated: z.boolean(),
  firFiled: z.boolean(),
  firNumber: ShortText,
  policeStation: ShortText,
  policeConfirmationDone: z.boolean(),
  victimHasBankAccount: z.boolean(),
  pmsbyDebitSeen: z.boolean(),
  victimVehicleInsured: z.boolean(),
  reporterRelation: ShortText,
  preferredLanguage: Language,
} as const satisfies { [K in FactKey]: z.ZodType };

export type FactValue<K extends FactKey> = z.output<(typeof FACT_VALUE_SCHEMAS)[K]>;

export const FACT_STATUSES = ["heard", "confirmed", "conflicting"] as const;
export const FactStatus = z.enum(FACT_STATUSES);
export type FactStatus = z.infer<typeof FactStatus>;

export const FACT_SOURCES = ["user", "witness", "diary"] as const;
export const FactSource = z.enum(FACT_SOURCES);
export type FactSource = z.infer<typeof FactSource>;

/** One claimed value for a fact, with where it came from. */
export type FactCandidate<K extends FactKey = FactKey> = {
  value: FactValue<K>;
  confidence: number;
  source: FactSource;
  sourceTurnId: string;
  /** The exact words the value came from. */
  sourceQuote: string;
  updatedAt: string;
};

export type Fact<K extends FactKey = FactKey> = {
  [P in K]: FactCandidate<P> & {
    key: P;
    status: FactStatus;
    /** When status is "conflicting": the earlier value it contradicts, and that value's status. */
    previous?: FactCandidate<P> & { status: Exclude<FactStatus, "conflicting"> };
  };
}[K];

export type FactMap = { [K in FactKey]?: Fact<K> };

/** Runtime shape of a stored fact (value checked per key). */
export const FactSchema = z
  .object({
    key: FactKey,
    value: z.unknown(),
    confidence: z.number().min(0).max(1),
    status: FactStatus,
    source: FactSource,
    sourceTurnId: z.string().min(1),
    sourceQuote: z.string().min(1),
    updatedAt: z.iso.datetime({ offset: true }),
    previous: z
      .object({
        value: z.unknown(),
        confidence: z.number().min(0).max(1),
        status: z.enum(["heard", "confirmed"]),
        source: FactSource,
        sourceTurnId: z.string().min(1),
        sourceQuote: z.string().min(1),
        updatedAt: z.iso.datetime({ offset: true }),
      })
      .optional(),
  })
  .superRefine((fact, ctx) => {
    if (parseFactValue(fact.key, fact.value) === null) {
      ctx.addIssue({ code: "custom", message: `invalid value for ${fact.key}`, path: ["value"] });
    }
  });

/** Validates and normalises a value for its key. Returns null when it does not fit. */
export function parseFactValue<K extends FactKey>(key: K, value: unknown): FactValue<K> | null {
  const schema: z.ZodType = FACT_VALUE_SCHEMAS[key];
  const result = schema.safeParse(value);
  return result.success ? (result.data as FactValue<K>) : null;
}

/** A fact is "established" when it is confirmed, or heard clearly enough to act on. */
export function isEstablished(
  fact: { status: FactStatus; confidence: number } | undefined,
): boolean {
  if (!fact) return false;
  if (fact.status === "confirmed") return true;
  return fact.status === "heard" && fact.confidence >= CONFIDENCE_THRESHOLD;
}

const TIME_KEYS: ReadonlySet<FactKey> = new Set(["accidentTime", "hospitalAdmissionTime"]);

function normText(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

function stableJson(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(normText(value));
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function sameValue<K extends FactKey>(key: K, a: FactValue<K>, b: FactValue<K>): boolean {
  if (TIME_KEYS.has(key) && typeof a === "string" && typeof b === "string") {
    return Date.parse(a) === Date.parse(b);
  }
  return stableJson(a) === stableJson(b);
}

export type Comparison<K extends FactKey> =
  { kind: "same" } | { kind: "update"; value: FactValue<K> } | { kind: "conflict" };

function wildcardMatches(pattern: string, value: string): boolean {
  const re = new RegExp(`^${pattern.replace(/\*/g, ".*")}$`);
  return re.test(value);
}

/** Booleans that only ever move from false to true as the case progresses. */
const PROGRESS_FLAGS: ReadonlySet<FactKey> = new Set(["firFiled", "policeConfirmationDone"]);

/**
 * How a newly heard value relates to the current one: the same, a compatible
 * update (more detail, or the case moved on), or a real contradiction.
 */
export function compareValues<K extends FactKey>(
  key: K,
  current: FactValue<K>,
  next: FactValue<K>,
): Comparison<K> {
  if (sameValue(key, current, next)) return { kind: "same" };

  if (TIME_KEYS.has(key) && typeof current === "string" && typeof next === "string") {
    return Math.abs(Date.parse(current) - Date.parse(next)) <= TIME_TOLERANCE_MS
      ? { kind: "update", value: next }
      : { kind: "conflict" };
  }

  if (key === "offendingVehicleNumber" && typeof current === "string" && typeof next === "string") {
    if (wildcardMatches(current, next)) return { kind: "update", value: next };
    if (wildcardMatches(next, current)) return { kind: "same" };
    return { kind: "conflict" };
  }

  if (key === "offendingVehicleIdentified" && (current === "partial" || next === "partial")) {
    return { kind: "update", value: next };
  }

  if (key === "permanentDisabilityKnown" && current === "unknown_yet") {
    return { kind: "update", value: next };
  }

  if (PROGRESS_FLAGS.has(key) && current === false && next === true) {
    return { kind: "update", value: next };
  }

  if (key === "accidentPlace" && isPlace(current) && isPlace(next)) {
    const parts = ["city", "area", "state"] as const;
    const clash = parts.some(
      (p) => current[p] && next[p] && normText(current[p]) !== normText(next[p]),
    );
    if (clash) return { kind: "conflict" };
    const merged: PlaceValue = {
      ...(current as PlaceValue),
      ...stripUndefined(next as PlaceValue),
    };
    return { kind: "update", value: merged as FactValue<K> };
  }

  return { kind: "conflict" };
}

type PlaceValue = FactValue<"accidentPlace">;

function isPlace(v: unknown): v is PlaceValue {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}
