"use client";

import Link from "next/link";
import type { Messages, UiLanguage } from "@/i18n";
import type { CaseView } from "../client/api";
import { LanguageToggle } from "../ui/LanguageToggle";
import { MadadButton } from "../ui/MadadSheet";
import { OfflineBanner } from "../ui/OfflineBanner";
import { MuteIcon, SpeakerIcon } from "../ui/icons";
import { Wordmark } from "../ui/Wordmark";
import { useSpeaker } from "../voice/Speaker";

export function CaseHeader({
  view,
  lang,
  setLang,
  m,
  fellBack = false,
}: {
  view: CaseView | null;
  lang: UiLanguage;
  setLang: (l: UiLanguage) => void;
  m: Messages;
  /** A live service failed on the last turn and a fallback answered. */
  fellBack?: boolean;
}) {
  const { muted, setMuted } = useSpeaker();
  const live = view?.mode.voice === "live";
  return (
    <>
      <header className="border-line bg-canvas flex items-center justify-between gap-2 border-b px-4 py-2">
        <div className="min-w-0">
          <h1>
            <Link href="/" className="rounded-md">
              <Wordmark size="sm" />
            </Link>
          </h1>
          {view ? (
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm">
              {view.state.isDemo ? (
                <span className="bg-maybe-soft text-maybe rounded-full px-2 py-0.5 font-semibold">
                  {m.demoBadge}
                </span>
              ) : null}
              {fellBack ? (
                <span
                  title={m.voiceFallbackNote}
                  className="bg-maybe-soft text-maybe rounded-full px-2 py-0.5 font-semibold"
                >
                  {m.voiceFallback}
                  <span className="sr-only">: {m.voiceFallbackNote}</span>
                </span>
              ) : view.state.isDemo && !live ? null : (
                // A demo without a speech service is already said by the demo badge.
                <span
                  title={view.mode.notes.join(" ")}
                  className={`rounded-full px-2 py-0.5 font-semibold ${live ? "bg-pakka-soft text-pakka" : "bg-nahi-soft text-nahi"}`}
                >
                  {live ? m.voiceLive : m.voiceDemo}
                </span>
              )}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <MadadButton lang={lang} m={m} />
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            aria-pressed={muted}
            className={`press inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-2.5 text-base font-medium ${
              muted ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-soft"
            }`}
          >
            {muted ? <MuteIcon className="size-5" /> : <SpeakerIcon className="size-5" />}
            <span className="sr-only">{m.soundOff}</span>
          </button>
          <LanguageToggle value={lang} onChange={setLang} label={m.languageLabel} compact />
        </div>
      </header>
      <OfflineBanner m={m} />
    </>
  );
}
