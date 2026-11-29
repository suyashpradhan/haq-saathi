"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { Language } from "@/domain/language";
import { toSpeechLocale } from "@/providers/speechLanguage";
import { fetchSpeech, type TtsSource } from "../client/api";
import { useMuted } from "../client/prefs";

type Speakable = TtsSource | { text: string; language: Language };

type SpeakerApi = {
  /** Which item is playing, so its button can show "stop". */
  playingKey: string | null;
  play: (key: string, what: Speakable, opts?: { auto?: boolean }) => void;
  stop: () => void;
  muted: boolean;
  setMuted: (muted: boolean) => void;
};

const SpeakerContext = createContext<SpeakerApi | null>(null);

/** Neural voices (Edge "Natural", Chrome "Google", Apple "Premium") sound far less robotic. */
const NATURAL = /natural|neural|online|premium|enhanced|google/i;

function pickVoice(locale: string): SpeechSynthesisVoice | undefined {
  const lang = locale.slice(0, 2);
  const matching = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.replace("_", "-") === locale || v.lang.startsWith(lang));
  const score = (v: SpeechSynthesisVoice) =>
    (NATURAL.test(v.name) ? 4 : 0) +
    (v.lang.replace("_", "-") === locale ? 2 : 0) +
    (v.localService ? 0 : 1);
  return matching.sort((a, b) => score(b) - score(a))[0];
}

/** One voice at a time for the whole case screen. */
export function SpeakerProvider({ children }: { children: ReactNode }) {
  const [muted, setMutedPref] = useMuted();
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ticket = useRef(0);

  const stop = useCallback(() => {
    ticket.current += 1;
    audio.current?.pause();
    audio.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window)
      window.speechSynthesis.cancel();
    setPlayingKey(null);
  }, []);

  const play = useCallback(
    (key: string, what: Speakable, opts: { auto?: boolean } = {}) => {
      if (opts.auto && muted) return;
      stop();
      const mine = ++ticket.current;
      const done = () => {
        if (ticket.current === mine) setPlayingKey(null);
      };
      setPlayingKey(key);

      const speakInBrowser = (text: string, locale: string) => {
        if (!("speechSynthesis" in window)) return done();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = locale;
        u.rate = 1;
        u.volume = 1;
        const voice = pickVoice(locale);
        if (voice) u.voice = voice;
        u.onend = done;
        u.onerror = done;
        window.speechSynthesis.speak(u);
      };
      const playSource = (src: TtsSource) => {
        if (ticket.current !== mine) return;
        if (src.mode === "browser") return speakInBrowser(src.text, src.locale);
        const el = new Audio(src.url);
        el.volume = 1;
        el.onended = done;
        el.onerror = done;
        audio.current = el;
        el.play().catch(done);
      };

      if ("mode" in what) return playSource(what);
      void fetchSpeech(what.text, what.language).then((src) =>
        playSource(
          src ?? { mode: "browser", locale: toSpeechLocale(what.language), text: what.text },
        ),
      );
    },
    [muted, stop],
  );

  const setMuted = useCallback(
    (m: boolean) => {
      if (m) stop();
      setMutedPref(m);
    },
    [setMutedPref, stop],
  );

  useEffect(() => stop, [stop]);

  const value = useMemo(
    () => ({ playingKey, play, stop, muted, setMuted }),
    [playingKey, play, stop, muted, setMuted],
  );
  return <SpeakerContext.Provider value={value}>{children}</SpeakerContext.Provider>;
}

export function useSpeaker(): SpeakerApi {
  const ctx = useContext(SpeakerContext);
  if (!ctx) throw new Error("useSpeaker must be used inside SpeakerProvider");
  return ctx;
}
