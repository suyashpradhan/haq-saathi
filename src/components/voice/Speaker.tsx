"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Language } from "@/domain/language";

type SpeakerApi = {
  /** Which item is playing, so its button can show "stop". */
  playingKey: string | null;
  play: (key: string, text: string, language: Language) => void;
  stop: () => void;
};

const SpeakerContext = createContext<SpeakerApi | null>(null);

/** Hinglish is spoken Hindi, so the browser speaks it with a Hindi voice. */
const LOCALE: Record<Language, string> = { hi: "hi-IN", hinglish: "hi-IN", en: "en-IN", kn: "kn-IN" };

/** Neural voices (Edge "Natural", Chrome "Google", Apple "Premium") sound far less robotic. */
const NATURAL = /natural|neural|online|premium|enhanced|google/i;

function pickVoice(locale: string): SpeechSynthesisVoice | undefined {
  const lang = locale.slice(0, 2);
  const matching = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.replace("_", "-") === locale || v.lang.startsWith(lang));
  const score = (v: SpeechSynthesisVoice) =>
    (NATURAL.test(v.name) ? 4 : 0) + (v.lang.replace("_", "-") === locale ? 2 : 0);
  return matching.sort((a, b) => score(b) - score(a))[0];
}

/** Reads text aloud with the browser's own voice: free, and no key needed. */
export function SpeakerProvider({ children }: { children: ReactNode }) {
  const [playingKey, setPlayingKey] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlayingKey(null);
  }, []);

  const play = useCallback(
    (key: string, text: string, language: Language) => {
      stop();
      if (!("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = LOCALE[language];
      const voice = pickVoice(u.lang);
      if (voice) u.voice = voice;
      const done = () => setPlayingKey((k) => (k === key ? null : k));
      u.onend = done;
      u.onerror = done;
      setPlayingKey(key);
      window.speechSynthesis.speak(u);
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  const value = useMemo(() => ({ playingKey, play, stop }), [playingKey, play, stop]);
  return <SpeakerContext.Provider value={value}>{children}</SpeakerContext.Provider>;
}

export function useSpeaker(): SpeakerApi {
  const ctx = useContext(SpeakerContext);
  if (!ctx) throw new Error("useSpeaker must be used inside SpeakerProvider");
  return ctx;
}
