"use client";

import type { Messages, UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { LanguageToggle } from "../ui/LanguageToggle";
import { MadadButton } from "../ui/MadadSheet";
import { Wordmark } from "../ui/Wordmark";
import type { Start } from "./useStart";

const NAV = [
  { href: "#problem", key: "problem" },
  { href: "#how", key: "how" },
  { href: "#rights", key: "rights" },
  { href: "#flow", key: "flow" },
] as const;

/** The page's masthead: an honest "not a government website" strip, then the name and the way in. */
export function SiteHeader({
  lang,
  setLang,
  m,
  start,
}: {
  lang: UiLanguage;
  setLang: (l: UiLanguage) => void;
  m: Messages;
  start: Start;
}) {
  return (
    <header>
      <div className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-1.5 text-sm">
          <p>{landing.independent[lang]}</p>
          <p className="font-semibold">{landing.emergency[lang]}</p>
        </div>
      </div>
      <div className="bg-surface border-primary border-b-4">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3">
          <a href="#top" className="rounded-md">
            <Wordmark />
          </a>
          <nav aria-label={landing.nav.label[lang]} className="hidden min-[1200px]:block">
            <ul className="flex">
              {NAV.map((n) => (
                <li key={n.key}>
                  <a
                    href={n.href}
                    className="text-ink hover:bg-primary-soft hover:text-primary rounded-md px-2.5 py-2 text-base font-medium whitespace-nowrap"
                  >
                    {landing.nav[n.key][lang]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <MadadButton lang={lang} m={m} />
            <LanguageToggle
              value={lang}
              onChange={setLang}
              label={m.languageLabel}
              compact
              spelled
            />
            <button
              type="button"
              onClick={() => void start.open(false)}
              disabled={start.busy !== null}
              className="press bg-primary hidden min-h-11 rounded-lg px-4 text-base font-bold whitespace-nowrap text-white disabled:opacity-60 md:block"
            >
              {start.busy === "case" ? landing.starting[lang] : landing.start[lang]}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
