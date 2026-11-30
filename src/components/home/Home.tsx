"use client";

import { useState } from "react";
import { checkStory, type StoryCheck } from "@/check/checkStory";
import { messages } from "@/i18n";
import { useUiLanguage } from "../client/prefs";
import { LanguageToggle } from "../ui/LanguageToggle";
import { MadadButton } from "../ui/MadadSheet";
import { Wordmark } from "../ui/Wordmark";
import { SpeakerProvider } from "../voice/Speaker";
import { landing } from "@/i18n/landing";
import { Result } from "./Result";
import { StoryForm } from "./StoryForm";

/**
 * The whole prototype on one page: write what happened, then see what to do
 * first, what the family may be owed, and what to say. Nothing leaves the
 * browser and no keys are needed.
 */
export function Home() {
  const [lang, setLang] = useUiLanguage();
  const m = messages[lang];
  const [story, setStory] = useState("");
  const [result, setResult] = useState<StoryCheck | null>(null);

  const check = (text: string) => {
    setStory(text);
    setResult(checkStory(text, new Date()));
    window.scrollTo({ top: 0 });
  };

  return (
    <SpeakerProvider>
      <div className="flex min-h-dvh flex-col">
        <header className="border-line bg-surface border-b">
          <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-2 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setResult(null)}
              className="rounded-md"
              aria-label="Haq Saathi"
            >
              <Wordmark size="sm" />
            </button>
            <span className="flex-1" />
            <MadadButton lang={lang} m={m} />
            <LanguageToggle value={lang} onChange={setLang} label={m.languageLabel} compact spelled />
          </div>
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
          {result ? (
            <Result check={result} lang={lang} m={m} onBack={() => setResult(null)} />
          ) : (
            <StoryForm initial={story} lang={lang} onCheck={check} />
          )}
        </main>

        <footer className="text-ink-soft mx-auto w-full max-w-3xl px-4 pb-8 text-center text-xs sm:px-6">
          {landing.footer[lang]}
        </footer>
      </div>
    </SpeakerProvider>
  );
}
