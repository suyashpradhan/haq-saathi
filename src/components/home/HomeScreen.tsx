"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { messages } from "@/i18n";
import { MicButton } from "../MicButton";
import { useUiLanguage } from "../client/prefs";
import { startCase } from "../client/startCase";
import { LanguageToggle } from "../ui/LanguageToggle";
import { MadadButton } from "../ui/MadadSheet";
import { OfflineBanner } from "../ui/OfflineBanner";
import { Wordmark } from "../ui/Wordmark";

export function HomeScreen() {
  const router = useRouter();
  const [lang, setLang] = useUiLanguage();
  const [busy, setBusy] = useState<"mic" | "demo" | null>(null);
  const [failed, setFailed] = useState(false);
  const m = messages[lang];

  async function open(demo: boolean) {
    setBusy(demo ? "demo" : "mic");
    setFailed(false);
    const href = await startCase(demo);
    if (!href) {
      setBusy(null);
      setFailed(true);
      return;
    }
    router.push(href);
  }

  return (
    <main className="flex flex-1 flex-col pb-6">
      <OfflineBanner m={m} />
      <div className="flex items-center justify-between gap-3 px-6 pt-5">
        <MadadButton lang={lang} m={m} />
        <LanguageToggle value={lang} onChange={setLang} label={m.languageLabel} />
      </div>

      <header className="mt-5 px-6 text-center">
        <Wordmark />
        <h1 className="text-ink-soft mt-2 text-lg font-normal">{m.tagline}</h1>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-6">
        <MicButton
          label={m.micLabel}
          state={busy === "mic" ? "starting" : "idle"}
          disabled={busy !== null}
          onPress={() => void open(false)}
          describedBy="mic-hint"
        />
        <div className="text-center" aria-hidden="true">
          <p className="text-[1.75rem] leading-tight font-semibold">{m.micLabel}</p>
          <p id="mic-hint" className="text-ink-soft mt-1 text-lg">
            {m.micHint}
          </p>
        </div>
        <p role="status" aria-live="polite" className="text-urgent text-center text-base empty:hidden">
          {failed ? m.networkError : ""}
        </p>
      </section>

      <footer className="px-6 text-center">
        <button
          type="button"
          onClick={() => void open(true)}
          disabled={busy !== null}
          className="press text-primary min-h-14 rounded-full px-5 text-lg font-medium underline decoration-2 underline-offset-4 disabled:opacity-60"
        >
          {busy === "demo" ? m.starting : m.demoLink}
        </button>
      </footer>
    </main>
  );
}
