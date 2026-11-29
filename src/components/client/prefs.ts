"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { DEFAULT_UI_LANGUAGE, UI_LANGUAGES, type UiLanguage } from "@/i18n";

const EVENT = "haq:prefs";
const KEYS = { lang: "haq.uiLanguage", muted: "haq.muted" } as const;

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  window.dispatchEvent(new Event(EVENT));
}

const readLang = (): UiLanguage => {
  const v = read(KEYS.lang);
  return UI_LANGUAGES.find((l) => l === v) ?? DEFAULT_UI_LANGUAGE;
};

export function useUiLanguage(): [UiLanguage, (lang: UiLanguage) => void] {
  const lang = useSyncExternalStore(subscribe, readLang, () => DEFAULT_UI_LANGUAGE);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return [lang, useCallback((l: UiLanguage) => write(KEYS.lang, l), [])];
}

export function useMuted(): [boolean, (muted: boolean) => void] {
  const muted = useSyncExternalStore(
    subscribe,
    () => read(KEYS.muted) === "1",
    () => false,
  );
  return [muted, useCallback((m: boolean) => write(KEYS.muted, m ? "1" : "0"), [])];
}
