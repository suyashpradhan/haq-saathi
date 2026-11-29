"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { messages } from "@/i18n";
import { MicButton } from "../MicButton";
import { api } from "../client/api";
import { useUiLanguage } from "../client/prefs";
import { LanguageToggle } from "../ui/LanguageToggle";
import { Wordmark } from "../ui/Wordmark";

/** Read by the case screen: start listening (or greet) as soon as it opens. */
export const startFlag = (caseId: string) => `haq.start.${caseId}`;

export function HomeScreen() {
  const router = useRouter();
  const [lang, setLang] = useUiLanguage();
  const [busy, setBusy] = useState<"mic" | "demo" | null>(null);
  const [failed, setFailed] = useState(false);
  const m = messages[lang];

  async function open(demo: boolean) {
    setBusy(demo ? "demo" : "mic");
    setFailed(false);
    const res = await api.createCase(demo);
    if (!res.ok) {
      setBusy(null);
      setFailed(true);
      return;
    }
    try {
      sessionStorage.setItem(startFlag(res.data.caseId), demo ? "greet" : "listen");
    } catch {
      // Without storage the case screen simply waits for a tap.
    }
    router.push(`/case/${res.data.caseId}`);
  }

  return (
    <main className="flex flex-1 flex-col px-6 pt-5 pb-6">
      <div className="flex justify-end">
        <LanguageToggle value={lang} onChange={setLang} label={m.languageLabel} />
      </div>

      <header className="mt-5 text-center">
        <Wordmark />
        <h1 className="text-ink-soft mt-2 text-lg font-normal">{m.tagline}</h1>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center gap-5 py-6">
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

      <footer className="text-center">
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
