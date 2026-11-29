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
            ? "border-line bg-surface h-14 border-b px-5"
            : "border-line bg-surface border-b px-4 py-2"
        }`}
      >
        <div className={`min-w-0 ${wide ? "flex items-center gap-4" : ""}`}>
          <h1>
            <Link href="/" className="rounded-md">
              <Wordmark size="sm" />
            </Link>
          </h1>
          {wide && view ? (
            <p className="border-line text-ink-soft border-l pl-4 text-sm">
              <span className="text-ink font-medium">{m.caseLiveTitle}</span>
              {typeof victim === "string" ? (
                <span> · {t(lang, "caseVictim", { name: victim })}</span>
              ) : null}
            </p>
          ) : null}
          {view ? (
            <p className={`flex flex-wrap items-center gap-1.5 text-xs ${wide ? "" : "mt-0.5"}`}>
              {fellBack ? (
                <span
                  title={m.voiceFallbackNote}
                  className="bg-maybe-soft text-maybe rounded-md px-1.5 py-0.5 font-medium"
                >
                  {m.voiceFallback}
                  <span className="sr-only">: {m.voiceFallbackNote}</span>
                </span>
              ) : (
                <span
                  title={view.mode.notes.join(" ")}
                  className={`rounded-md px-1.5 py-0.5 font-medium ${live ? "bg-pakka-soft text-pakka" : "bg-nahi-soft text-nahi"}`}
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
            className={`press inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium ${
              muted ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-soft hover:bg-canvas"
            }`}
          >
            {muted ? <MuteIcon className="size-4" /> : <SpeakerIcon className="size-4" />}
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
