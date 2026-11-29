import type { UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { CheckIcon, PhoneIcon, PlayIcon } from "../ui/icons";
import { Section } from "./Section";
import type { Start } from "./useStart";

/** The rules that keep it honest, then one last way in. */
export function TrustSection({ lang, start }: { lang: UiLanguage; start: Start }) {
  const t = landing.trust;
  const f = landing.final;
  return (
    <>
      <Section id="trust" title={t.heading[lang]} tone="canvas">
        <ul className="grid gap-4 md:grid-cols-2">
          {t.points.map((point, i) => (
            <li key={i} className="bg-surface border-line flex items-start gap-3 rounded-xl border p-5 text-lg leading-snug">
              <CheckIcon className="text-pakka mt-0.5 size-6 shrink-0" />
              {point[lang]}
            </li>
          ))}
        </ul>
        <p className="border-primary bg-primary-soft mt-6 border-l-4 px-5 py-4 text-lg font-semibold">
          {t.disclaimer[lang]}
        </p>
      </Section>

      <section aria-labelledby="final-title" className="bg-primary-strong text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 id="final-title" className="text-[1.75rem] font-bold">
              {f.heading[lang]}
            </h2>
            <p className="mt-2 text-xl">{f.body[lang]}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="tel:112"
              className="press bg-urgent inline-flex min-h-14 items-center gap-2 rounded-lg px-6 text-lg font-bold text-white"
            >
              <PhoneIcon className="size-5" />
              112
            </a>
            <button
              type="button"
              onClick={() => void start.open(false)}
              disabled={start.busy !== null}
              className="press text-primary-strong min-h-14 rounded-lg bg-white px-6 text-lg font-bold disabled:opacity-70"
            >
              {start.busy === "case" ? landing.starting[lang] : landing.start[lang]}
            </button>
            <button
              type="button"
              onClick={() => void start.open(true)}
              disabled={start.busy !== null}
              className="press inline-flex min-h-14 items-center gap-2 rounded-lg border-2 border-white px-6 text-lg font-bold text-white disabled:opacity-70"
            >
              <PlayIcon className="size-5" />
              {start.busy === "demo" ? landing.starting[lang] : landing.demo[lang]}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
