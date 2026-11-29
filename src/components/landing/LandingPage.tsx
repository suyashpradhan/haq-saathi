"use client";

import { messages } from "@/i18n";
import { landing } from "@/i18n/landing";
import { PROBLEM_FACTS } from "@/rules/publicFacts";
import { useUiLanguage } from "../client/prefs";
import { MicIcon, PlayIcon } from "../ui/icons";
import { LanguageToggle } from "../ui/LanguageToggle";
import { MadadButton } from "../ui/MadadSheet";
import { OfflineBanner } from "../ui/OfflineBanner";
import { Wordmark } from "../ui/Wordmark";
import { useStart } from "./useStart";

/** The front door: one sentence, one button. A panicked relative should never have to look for the way in. */
export function LandingPage() {
  const [lang, setLang] = useUiLanguage();
  const m = messages[lang];
  const start = useStart();
  const fact = PROBLEM_FACTS[0]!;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-line bg-surface border-b">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Wordmark size="sm" />
        <span className="flex-1" />
        <MadadButton lang={lang} m={m} />
        <LanguageToggle value={lang} onChange={setLang} label={m.languageLabel} compact spelled />
        </div>
      </header>
      <OfflineBanner m={m} />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-12 text-center">
        <p className="text-primary bg-primary-soft rounded-full px-3 py-1 text-xs font-semibold">
          {landing.eyebrow[lang]}
        </p>
        <h1 className="mt-5 text-[2rem] leading-[1.15] font-semibold tracking-tight sm:text-5xl">
          {landing.title[lang]}
        </h1>
        <p className="text-ink-soft mt-4 max-w-xl text-base leading-relaxed sm:text-lg">{landing.body[lang]}</p>

        <button
          type="button"
          onClick={() => void start.open("listen")}
          disabled={start.busy !== null}
          className="press bg-primary hover:bg-primary-strong mt-8 inline-flex min-h-12 items-center gap-2 rounded-lg px-6 text-base font-semibold text-white shadow-sm disabled:opacity-70"
        >
          <MicIcon className="size-5" />
          {start.busy === "listen" ? landing.starting[lang] : landing.start[lang]}
        </button>
        <button
          type="button"
          onClick={() => void start.open("example")}
          disabled={start.busy !== null}
          className="press text-primary hover:bg-primary-soft mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold"
        >
          <PlayIcon className="size-4" />
          {start.busy === "example" ? landing.starting[lang] : landing.example[lang]}
        </button>
        <p role="status" aria-live="polite" className="text-urgent mt-2 font-semibold empty:hidden">
          {start.failed ? landing.startFailed[lang] : ""}
        </p>
        <p className="text-ink-soft mt-3 text-sm">
          {landing.flowNote[lang]}{" "}
          <a
            href="https://wisprflow.ai"
            target="_blank"
            rel="noreferrer"
            className="text-primary font-medium underline underline-offset-4"
          >
            {landing.getFlow[lang]}
          </a>
        </p>

        <ol className="mt-12 grid w-full gap-3 sm:grid-cols-3">
          {landing.steps.map((step, i) => (
            <li
              key={step.en}
              className="bg-surface border-line flex items-center gap-3 rounded-xl border px-4 py-3 text-left"
            >
              <span className="bg-primary-soft text-primary grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold">
                {i + 1}
              </span>
              <span className="text-sm leading-snug font-medium">{step[lang]}</span>
            </li>
          ))}
        </ol>

        <p className="text-ink-soft mt-8 max-w-xl text-sm">
          <strong className="text-ink">{fact.figure[lang]}</strong> {fact.label[lang]}.
        </p>
      </main>

      <footer className="text-ink-soft mx-auto w-full max-w-6xl px-5 py-6 text-center text-xs">
        {landing.footer[lang]}
      </footer>
    </div>
  );
}
