"use client";

import { messages } from "@/i18n";
import { useUiLanguage } from "../client/prefs";
import { OfflineBanner } from "../ui/OfflineBanner";
import { FlowSection } from "./FlowSection";
import { Hero } from "./Hero";
import { HowSection } from "./HowSection";
import { ProblemSection } from "./ProblemSection";
import { RightsTable } from "./RightsTable";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TrustSection } from "./TrustSection";
import { useStart } from "./useStart";

/** The front door: what the problem is, what Haq Saathi does, and a way in. */
export function LandingPage() {
  const [lang, setLang] = useUiLanguage();
  const m = messages[lang];
  const start = useStart();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader lang={lang} setLang={setLang} m={m} start={start} />
      <OfflineBanner m={m} />
      <main className="flex-1">
        <Hero lang={lang} m={m} start={start} />
        <ProblemSection lang={lang} />
        <HowSection lang={lang} />
        <RightsTable lang={lang} />
        <FlowSection lang={lang} />
        <TrustSection lang={lang} start={start} />
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
