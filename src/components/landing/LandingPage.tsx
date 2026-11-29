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
      <header className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-4 sm:gap-3 sm:px-5">
        <Wordmark size="sm" />
        <span className="flex-1" />
        <MadadButton lang={lang} m={m} />
        <LanguageToggle value={lang} onChange={setLang} label={m.languageLabel} compact spelled />
      </header>
      <OfflineBanner m={m} />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-10 text-center">
        <p className="text-primary bg-primary-soft rounded-full px-4 py-1.5 text-base font-semibold">
          {landing.eyebrow[lang]}
        </p>
        <h1 className="mt-6 text-[2.4rem] leading-[1.1] font-bold tracking-tight sm:text-[3.4rem]">
          {landing.title[lang]}
        </h1>
        <p className="text-ink-soft mt-5 max-w-2xl text-xl leading-relaxed">{landing.body[lang]}</p>

        <button
          type="button"
          onClick={() => void start.open("listen")}
          disabled={start.busy !== null}
          className="press bg-primary shadow-mic mt-10 inline-flex min-h-18 items-center gap-3 rounded-full px-10 text-xl font-bold text-white disabled:opacity-70"
        >
          <MicIcon className="size-7" />
          {start.busy === "listen" ? landing.starting[lang] : landing.start[lang]}
        </button>
        <button
          type="button"
          onClick={() => void start.open("example")}
          disabled={start.busy !== null}
          className="press text-primary mt-4 inline-flex min-h-12 items-center gap-2 rounded-full px-4 text-lg font-semibold underline underline-offset-4"
        >
          <PlayIcon className="size-5" />
          {start.busy === "example" ? landing.starting[lang] : landing.example[lang]}
        </button>
        <p role="status" aria-live="polite" className="text-urgent mt-2 font-semibold empty:hidden">
          {start.failed ? landing.startFailed[lang] : ""}
        </p>
        <p className="text-ink-soft mt-4 text-base">
          {landing.flowNote[lang]}{" "}
          <a
            href="https://wisprflow.ai"
            target="_blank"
            rel="noreferrer"
            className="text-primary font-semibold underline underline-offset-4"
          >
            {landing.getFlow[lang]}
          </a>
        </p>

        <ol className="mt-14 grid w-full gap-3 sm:grid-cols-3">
          {landing.steps.map((step, i) => (
            <li
              key={step.en}
              className="bg-surface shadow-card flex items-center gap-3 rounded-2xl px-4 py-3 text-left"
            >
              <span className="bg-primary-soft text-primary grid size-9 shrink-0 place-items-center rounded-full font-bold">
                {i + 1}
              </span>
              <span className="text-lg leading-snug font-semibold">{step[lang]}</span>
            </li>
          ))}
        </ol>

        <p className="text-ink-soft mt-8 max-w-xl text-base">
          <strong className="text-ink">{fact.figure[lang]}</strong> {fact.label[lang]}.
        </p>
      </main>

      <footer className="text-ink-soft mx-auto w-full max-w-5xl px-5 py-6 text-center text-sm">
        {landing.footer[lang]}
      </footer>
    </div>
  );
}
