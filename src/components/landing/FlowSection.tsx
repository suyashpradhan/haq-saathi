import type { UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { KeyboardIcon, LinkIcon, MicIcon, WitnessIcon } from "../ui/icons";
import { Section } from "./Section";

/** How speaking works: Wispr Flow first, the microphone and typing as fallbacks. */
export function FlowSection({ lang }: { lang: UiLanguage }) {
  const f = landing.flow;
  return (
    <Section id="flow" title={f.heading[lang]} intro={f.intro[lang]}>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <ol className="flex flex-col gap-4">
          {f.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-4">
              <span className="bg-primary flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-bold text-white">
                {i + 1}
              </span>
              <p className="pt-1.5 text-xl leading-snug">{step[lang]}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-3">
          <p className="border-line bg-canvas flex items-start gap-3 rounded-xl border p-4 text-lg leading-snug">
            <span className="text-primary flex shrink-0 gap-1 pt-0.5">
              <MicIcon className="size-6" />
              <KeyboardIcon className="size-6" />
            </span>
            {f.noFlow[lang]}
          </p>
          <p className="border-line bg-canvas flex items-start gap-3 rounded-xl border p-4 text-lg leading-snug">
            <WitnessIcon className="text-primary size-6 shrink-0" />
            {f.witnessNote[lang]}
          </p>
          <a
            href="https://wisprflow.ai"
            target="_blank"
            rel="noreferrer"
            className="text-primary inline-flex min-h-12 items-center gap-2 self-start text-lg font-bold underline underline-offset-4"
          >
            <LinkIcon className="size-5" />
            {f.getFlow[lang]}
          </a>
        </div>
      </div>
    </Section>
  );
}
