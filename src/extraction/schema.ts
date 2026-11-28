import { z } from "zod";
import { FactPatch } from "@/domain/events";
import { FactKey } from "@/domain/facts";
import { Language } from "@/domain/language";

export const DISTRESS_LEVELS = ["low", "medium", "high"] as const;
export const DistressLevel = z.enum(DISTRESS_LEVELS);
export type DistressLevel = z.infer<typeof DistressLevel>;

/** What the EXTRACTOR returns (docs/PROMPTS.md). Values are checked per key afterwards. */
export const ExtractorOutput = z.object({
  facts: z
    .array(
      z.object({
        key: FactKey,
        value: z.unknown(),
        confidence: z.number().min(0).max(1),
        quote: z.string().trim().min(1).max(500),
        contradicts: FactKey.nullish(),
      }),
    )
    .max(40),
  userSaidUnknown: z.array(FactKey).default([]),
  language: Language,
  distressLevel: DistressLevel,
});
export type ExtractorOutput = z.infer<typeof ExtractorOutput>;

/** A quote we could not find in what was said is still kept, but must be confirmed. */
export const UNGROUNDED_CONFIDENCE_CAP = 0.6;

export type DroppedFact = { key: FactKey; reason: "invalid_value" | "duplicate" | "said_unknown" };

const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/["'“”‘’.,!?;:।]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** True when the quote is really in the utterance (ignoring case, spacing, punctuation). */
export function isGrounded(quote: string, utterance: string): boolean {
  return normalise(utterance).includes(normalise(quote));
}

/**
 * Turns extractor output into fact patches the event log accepts. Values that
 * fail the per-key schema are dropped, never repaired; quotes that are not in
 * the utterance cap the confidence so the user is asked to confirm.
 */
export function toFactPatches(
  output: ExtractorOutput,
  utterance: string,
): { patches: FactPatch[]; dropped: DroppedFact[] } {
  const patches = new Map<FactKey, FactPatch>();
  const dropped: DroppedFact[] = [];
  const unknown = new Set(output.userSaidUnknown);

  for (const raw of output.facts) {
    if (unknown.has(raw.key)) {
      dropped.push({ key: raw.key, reason: "said_unknown" });
      continue;
    }
    const confidence = isGrounded(raw.quote, utterance)
      ? raw.confidence
      : Math.min(raw.confidence, UNGROUNDED_CONFIDENCE_CAP);
    const parsed = FactPatch.safeParse({
      key: raw.key,
      value: raw.value,
      confidence,
      quote: raw.quote,
      ...(raw.contradicts ? { contradicts: raw.contradicts } : {}),
    });
    if (!parsed.success) {
      dropped.push({ key: raw.key, reason: "invalid_value" });
      continue;
    }
    const existing = patches.get(raw.key);
    if (existing && existing.confidence >= parsed.data.confidence) {
      dropped.push({ key: raw.key, reason: "duplicate" });
      continue;
    }
    if (existing) dropped.push({ key: raw.key, reason: "duplicate" });
    patches.set(raw.key, parsed.data);
  }
  return { patches: [...patches.values()], dropped };
}

const Nullable = z
  .string()
  .trim()
  .max(300)
  .nullish()
  .transform((v) => (v ? v : null));

/** What the WITNESS prompt returns (docs/PROMPTS.md section 3). */
export const WitnessOutput = z.object({
  transcriptClean: z.string().max(10000),
  translationEn: z.string().min(1).max(10000),
  vehicle: z.object({
    type: Nullable,
    colour: Nullable,
    make: Nullable,
    numberPartial: Nullable,
    direction: Nullable,
    speedImpression: Nullable,
  }),
  event: z
    .string()
    .trim()
    .max(2000)
    .nullish()
    .transform((v) => (v ? v : null)),
  witnessDetails: z.object({ nameIfGiven: Nullable, phoneIfGiven: Nullable, role: Nullable }),
  quotes: z.record(z.string(), z.string().nullable()).default({}),
});
export type WitnessOutput = z.infer<typeof WitnessOutput>;
