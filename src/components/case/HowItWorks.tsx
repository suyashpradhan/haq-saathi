import type { UiLanguage } from "@/i18n";
import { guide } from "@/i18n/guide";
import { landing } from "@/i18n/landing";
import { PlayIcon } from "../ui/icons";

/** Before anyone speaks: what this screen does, in four steps, and a way to see it work. */
export function HowItWorks({
  lang,
  busy,
  onExample,
}: {
  lang: UiLanguage;
  busy: boolean;
  onExample: () => void;
}) {
  return (
    <section aria-labelledby="guide-title" className="flex flex-col gap-5">
      <div>
        <h2 id="guide-title" className="text-lg font-semibold">
          {guide.title[lang]}
        </h2>
        <p className="text-ink-soft mt-1 max-w-xl">{guide.intro[lang]}</p>
      </div>

      <ol className="bg-surface border-line divide-line divide-y rounded-xl border">
        {guide.steps.map((step, i) => (
          <li key={step.title.en} className="flex gap-3 px-4 py-3.5">
            <span className="bg-primary-soft text-primary grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold">
              {i + 1}
            </span>
            <div className="min-w-0">
              <p className="font-semibold">{step.title[lang]}</p>
              <p className="text-ink-soft mt-0.5 text-sm">{step.body[lang]}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="border-line rounded-xl border border-dashed px-4 py-3.5">
        <p className="text-sm font-semibold">{guide.mentionTitle[lang]}</p>
        <p className="text-ink-soft mt-0.5 text-sm">{guide.mention[lang]}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-ink-soft text-sm">{guide.exampleLead[lang]}</span>
        <button
          type="button"
          onClick={onExample}
          disabled={busy}
          className="press border-line bg-surface hover:bg-canvas inline-flex min-h-10 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold disabled:opacity-60"
        >
          <PlayIcon className="text-primary size-4" />
          {landing.example[lang]}
        </button>
      </div>
    </section>
  );
}
