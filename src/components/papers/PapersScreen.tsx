"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { whatsAppLink } from "@/documents/share";
import { messages } from "@/i18n";
import { evidenceApi, type DocumentsView } from "../client/api";
import { useUiLanguage } from "../client/prefs";
import { BackIcon, PrintIcon, ShareIcon } from "../ui/icons";
import { LanguageToggle } from "../ui/LanguageToggle";
import { SpeakButton } from "../ui/SpeakButton";
import { SpeakerProvider } from "../voice/Speaker";
import { DocView } from "./DocView";

export function PapersScreen({ caseId }: { caseId: string }) {
  return (
    <SpeakerProvider>
      <Papers caseId={caseId} />
    </SpeakerProvider>
  );
}

function Papers({ caseId }: { caseId: string }) {
  const [lang, setLang] = useUiLanguage();
  const m = messages[lang];
  const [pack, setPack] = useState<DocumentsView | null>(null);
  const [failed, setFailed] = useState(false);
  const requested = useRef(false);

  const make = useCallback(async () => {
    setFailed(false);
    const res = await evidenceApi.documents(caseId, lang);
    if (res.ok) setPack(res.data);
    else setFailed(true);
  }, [caseId, lang]);

  // Each visit makes the pack once (and logs it once), even under React's dev double effects.
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    void make();
  }, [make]);

  const backHref = `/case/${encodeURIComponent(caseId)}`;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
      <header className="bg-canvas/95 border-line sticky top-0 z-10 flex items-center gap-2 border-b px-3 py-2 backdrop-blur print:hidden">
        <Link
          href={backHref}
          className="press text-ink inline-flex min-h-12 items-center gap-2 rounded-xl px-2 text-base font-semibold"
        >
          <BackIcon className="size-6" />
          {m.papersBack}
        </Link>
        <span className="flex-1" />
        <LanguageToggle value={lang} onChange={setLang} label={m.languageLabel} compact />
      </header>

      <main className="flex flex-1 flex-col gap-4 px-4 py-5 print:p-0">
        <div className="flex flex-col gap-3 print:hidden">
          <h1 className="text-2xl font-bold">{m.papersTitle}</h1>
          {!pack && !failed ? (
            <p role="status" className="text-ink-soft text-lg">
              {m.papersMaking}
            </p>
          ) : null}
          {failed ? (
            <div role="alert" className="bg-maybe-soft rounded-2xl p-4">
              <p className="text-lg">{m.papersFailed}</p>
              <button
                type="button"
                onClick={() => void make()}
                className="press bg-primary mt-3 min-h-14 rounded-2xl px-6 text-lg font-bold text-white"
              >
                {m.retry}
              </button>
            </div>
          ) : null}
          {pack ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="press bg-primary flex min-h-14 items-center justify-center gap-2 rounded-2xl px-3 text-lg font-bold text-white"
                >
                  <PrintIcon className="size-6" />
                  {m.papersPrint}
                </button>
                <a
                  href={whatsAppLink(pack.shareText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#1f7a4d] px-3 text-lg font-bold text-white"
                >
                  <ShareIcon className="size-6" />
                  {m.papersShare}
                </a>
              </div>
              <div className="bg-surface rounded-card shadow-card flex items-center gap-3 p-4">
                <SpeakButton
                  id="summary"
                  text={pack.summary.spoken}
                  language={pack.summary.language}
                  source={pack.tts}
                  label={m.kagazListen}
                  stopLabel={m.stop}
                />
                <p className="text-lg font-semibold">{m.kagazListen}</p>
              </div>
              <p className="text-ink-soft text-lg">{m.papersNote}</p>
              <nav aria-label={m.papersContents}>
                <h2 className="text-lg font-bold">{m.papersContents}</h2>
                <ol className="mt-2 list-decimal space-y-1 pl-6 text-lg">
                  {pack.documents.map((d) => (
                    <li key={d.kind}>
                      <a
                        href={`#doc-${d.kind}`}
                        className="text-primary underline underline-offset-4"
                      >
                        {d.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </>
          ) : null}
        </div>

        {pack?.documents.map((doc, i) => (
          <DocView key={doc.kind} doc={doc} first={i === 0} />
        ))}
      </main>
    </div>
  );
}
