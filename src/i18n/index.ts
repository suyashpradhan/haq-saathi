import { en } from "./en";
import { hi } from "./hi";
import type { MessageKey, Messages } from "./types";

export const UI_LANGUAGES = ["hi", "en"] as const;
export type UiLanguage = (typeof UI_LANGUAGES)[number];
export const DEFAULT_UI_LANGUAGE: UiLanguage = "hi";

export const messages: Record<UiLanguage, Messages> = { hi, en };

export function t(lang: UiLanguage, key: MessageKey): string {
  return messages[lang][key];
}

export type { MessageKey, Messages };
