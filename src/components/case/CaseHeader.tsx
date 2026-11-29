"use client";

import Link from "next/link";
import { t, type Messages, type UiLanguage } from "@/i18n";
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
  wide = false,
}: {
  view: CaseView | null;
  lang: UiLanguage;
  setLang: (l: UiLanguage) => void;
  m: Messages;
  /** A live service failed on the last turn and a fallback answered. */
  fellBack?: boolean;
  /** The laptop workspace: a wider bar with the case's title. */
  wide?: boolean;
}) {
  const { muted, setMuted } = useSpeaker();
  const live = view?.mode.voice === "live";
  const victim = view?.state.facts.victimName?.value;
  return (
    <>
      <header
        className={`flex items-center justify-between gap-2 ${
          wide
            ? "border-line bg-canvas border-b px-6 py-3"
            : "border-line bg-canvas border-b px-4 py-2"
        }`}
      >
        <div className={`min-w-0 ${wide ? "flex items-center gap-4" : ""}`}>
          <h1>
            <Link href="/" className="rounded-md">
              <Wordmark size={wide ? "lg" : "sm"} />
            </Link>
          </h1>
          {wide && view ? (
            <p className="border-line text-ink-soft border-l pl-4 text-lg">
              <span className="text-ink font-semibold">
                {view.state.isDemo ? m.caseDemoTitle : m.caseLiveTitle}
              </span>
              {typeof victim === "string" ? (
                <span> · {t(lang, "caseVictim", { name: victim })}</span>
              ) : null}
            </p>
          ) : null}
          {view ? (
            <p className={`flex flex-wrap items-center gap-1.5 text-sm ${wide ? "" : "mt-0.5"}`}>
              {view.state.isDemo && !wide ? (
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
          <LanguageToggle
            value={lang}
            onChange={setLang}
            label={m.languageLabel}
            compact
            spelled={wide}
          />
        </div>
      </header>
      <OfflineBanner m={m} />
    </>
  );
}
