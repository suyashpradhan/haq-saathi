import { en } from "./en";
import { hi } from "./hi";
import type { MessageKey, Messages } from "./types";

export const UI_LANGUAGES = ["hi", "en"] as const;
export type UiLanguage = (typeof UI_LANGUAGES)[number];
export const DEFAULT_UI_LANGUAGE: UiLanguage = "en";

export const messages: Record<UiLanguage, Messages> = { hi, en };

export function t(lang: UiLanguage, key: MessageKey, vars: Record<string, string> = {}): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? `{${name}}`);
}

export type { MessageKey, Messages };
