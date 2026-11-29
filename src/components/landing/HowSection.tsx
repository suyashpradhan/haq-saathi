import type { UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { MaybeIcon, MicIcon, PaperIcon, RupeeIcon, SpeakerIcon, WitnessIcon } from "../ui/icons";
import { Section } from "./Section";

const ICONS = [MicIcon, MaybeIcon, RupeeIcon, SpeakerIcon, WitnessIcon, PaperIcon];

/** The six parts of the product, in the order a family meets them. */
export function HowSection({ lang }: { lang: UiLanguage }) {
  const h = landing.how;
  return (
    <Section id="how" title={h.heading[lang]} intro={h.intro[lang]}>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {h.parts.map((part, i) => {
          const Icon = ICONS[i] ?? MicIcon;
          return (
            <li key={i} className="border-line flex gap-4 rounded-xl border p-5">
              <span className="bg-primary-soft text-primary flex size-12 shrink-0 items-center justify-center rounded-lg">
                <Icon className="size-6" />
              </span>
              <div>
                <h3 className="text-xl font-bold">
                  <span className="text-ink-soft mr-1.5 tabular-nums">{i + 1}.</span>
                  {part.title[lang]}
                </h3>
                <p className="mt-1 text-lg leading-snug">{part.body[lang]}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
