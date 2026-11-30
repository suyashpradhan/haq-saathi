"use client";

import { useMemo, useState } from "react";
import type { StoryCheck } from "@/check/checkStory";
import type { Messages, UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import type { ScriptId } from "@/rules/types";
import { buildScript } from "@/scripts";
import { HaqTab } from "../case/HaqTab";
import { SpeakForMe } from "../case/SpeakForMe";
import { UrgentCard } from "../case/UrgentCard";
import { BackIcon } from "../ui/icons";

/** Screen two: what to do now (with the words to say), then what the family may be owed. */
export function Result({
  check,
  lang,
  m,
  onBack,
}: {
  check: StoryCheck;
  lang: UiLanguage;
  m: Messages;
  onBack: () => void;
}) {
  const [scriptId, setScriptId] = useState<ScriptId | null>(null);
  const [nowMs] = useState(() => Date.now());
  const { state, evaluation } = check;
  const facts = Object.keys(state.facts).length;
  const top = evaluation.actions[0];
  // A typed story is answered in the language it was written in.
  const replyLanguage = state.preferredLanguage ?? (lang === "en" ? "en" : "hi");
  const script = useMemo(
    () => (scriptId ? buildScript(scriptId, state, evaluation, replyLanguage) : null),
    [scriptId, state, evaluation, replyLanguage],
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="press text-ink-soft hover:text-ink -ml-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium"
        >
          <BackIcon className="size-4" />
          {landing.back[lang]}
        </button>
        <details className="border-line bg-surface mt-2 rounded-xl border px-4 py-3">
          <summary className="cursor-pointer text-sm">
            <span className="font-semibold">{landing.yourStory[lang]}</span>
            <span className="text-ink-soft"> · {landing.understood[lang].replace("{n}", String(facts))}</span>
          </summary>
          <p className="text-ink-soft mt-2 text-sm leading-relaxed">{check.story}</p>
        </details>
      </div>

      {facts === 0 ? (
        <section className="border-line bg-surface rounded-xl border p-5">
          <h2 className="text-lg font-semibold">{landing.nothingTitle[lang]}</h2>
          <p className="text-ink-soft mt-1">{landing.nothingBody[lang]}</p>
          <button
            type="button"
            onClick={onBack}
            className="press bg-primary hover:bg-primary-strong mt-4 min-h-11 rounded-lg px-4 text-sm font-semibold text-white"
          >
            {landing.back[lang]}
          </button>
        </section>
      ) : (
        <>
          {top ? (
            <UrgentCard
              action={top}
              clock={evaluation.clocks.find((c) => c.id === top.clockId)}
              nowMs={nowMs}
              lang={lang}
              m={m}
              onSpeakForMe={() => top.scriptId && setScriptId(top.scriptId)}
            />
          ) : null}
          <section aria-labelledby="haq-total">
            <HaqTab
              state={state}
              evaluation={evaluation}
              lang={lang}
              m={m}
              onOpenScript={setScriptId}
            />
          </section>
        </>
      )}

      {script ? <SpeakForMe script={script} lang={lang} m={m} onClose={() => setScriptId(null)} /> : null}
    </div>
  );
}
