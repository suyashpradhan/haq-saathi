import { z } from "zod";
import { DOCUMENT_KINDS } from "@/domain/events";

export const DocumentKind = z.enum(DOCUMENT_KINDS);
export type DocumentKind = z.infer<typeof DocumentKind>;

/** A form line. A null value prints as a blank line for the family to fill by hand. */
export const FormField = z.object({
  label: z.string(),
  value: z.string().nullable(),
  note: z.string().optional(),
});
export type FormField = z.infer<typeof FormField>;

export const DocBlock = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("heading"), text: z.string() }),
  z.object({ kind: z.literal("para"), text: z.string() }),
  /** Help for the family, printed in italics; never part of the form's own wording. */
  z.object({ kind: z.literal("note"), text: z.string() }),
  z.object({ kind: z.literal("fields"), numbered: z.boolean(), items: z.array(FormField) }),
  z.object({ kind: z.literal("checklist"), items: z.array(z.string()) }),
  z.object({
    kind: z.literal("table"),
    head: z.array(z.string()),
    rows: z.array(z.array(z.string())),
  }),
  z.object({ kind: z.literal("signature"), lines: z.array(z.string()) }),
]);
export type DocBlock = z.infer<typeof DocBlock>;

/**
 * One printable paper in the claim pack. Built from templates and the rules
 * engine only; the LLM may write the legal-aid narrative and nothing else.
 */
export const ClaimDocument = z.object({
  kind: DocumentKind,
  title: z.string(),
  subtitle: z.string(),
  blocks: z.array(DocBlock),
});
export type ClaimDocument = z.infer<typeof ClaimDocument>;
