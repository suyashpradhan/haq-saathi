import { z } from "zod";

/** Languages a user may speak in. Replies follow the speaker's language. */
export const LANGUAGES = ["hi", "en", "kn", "hinglish"] as const;
export const Language = z.enum(LANGUAGES);
export type Language = z.infer<typeof Language>;

/** Display text in the two UI languages (Hindi in Devanagari, simple English). */
export const LocalText = z.object({ hi: z.string().min(1), en: z.string().min(1) });
export type LocalText = z.infer<typeof LocalText>;

export function lt(hi: string, en: string): LocalText {
  return { hi, en };
}
