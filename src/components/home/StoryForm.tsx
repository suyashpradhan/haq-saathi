"use client";

import { useState } from "react";
import type { UiLanguage } from "@/i18n";
import { landing } from "@/i18n/landing";
import { PROBLEM_FACTS } from "@/rules/publicFacts";
import { PlayIcon } from "../ui/icons";
import { EXAMPLE_STORY } from "./example";

/** Screen one: a headline, one box, one button. */
export function StoryForm({
  initial,
  lang,
  onCheck,
}: {
  initial: string;
  lang: UiLanguage;
  onCheck: (story: string) => void;
}) {
  const [text, setText] = useState(initial);
  const [empty, setEmpty] = useState(false);
  const fact = PROBLEM_FACTS[0]!;

  const submit = () => {
    if (!text.trim()) return setEmpty(true);
    onCheck(text);
  };

  return (
    <div className="flex flex-col">
      <p className="text-primary text-sm font-semibold">{landing.eyebrow[lang]}</p>
      <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
        {landing.title[lang]}
      </h1>
      <p className="text-ink-soft mt-3 max-w-2xl text-base sm:text-lg">{landing.body[lang]}</p>

      <form
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor="story" className="font-semibold">
          {landing.label[lang]}
        </label>
        <textarea
          id="story"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setEmpty(false);
          }}
          rows={6}
          maxLength={3000}
          placeholder={landing.placeholder[lang]}
          aria-describedby="story-hint"
          aria-invalid={empty || undefined}
          className="bg-surface border-line focus:border-primary focus:ring-primary/15 placeholder:text-ink-soft/70 mt-2 w-full resize-y rounded-xl border px-4 py-3 text-base leading-relaxed shadow-sm outline-none focus:ring-4"
        />
        <p id="story-hint" className="text-ink-soft mt-2 text-sm">
          {empty ? (
            <span role="alert" className="text-urgent font-semibold">
              {landing.empty[lang]}
            </span>
          ) : (
            landing.hint[lang]
          )}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="press bg-primary hover:bg-primary-strong min-h-12 rounded-lg px-5 text-base font-semibold text-white shadow-sm"
          >
            {landing.submit[lang]}
          </button>
          <button
            type="button"
            onClick={() => {
              setText(EXAMPLE_STORY);
              onCheck(EXAMPLE_STORY);
            }}
            className="press text-primary hover:bg-primary-soft inline-flex min-h-12 items-center gap-2 rounded-lg px-3 text-sm font-semibold"
          >
            <PlayIcon className="size-4" />
            {landing.example[lang]}
          </button>
        </div>
      </form>

      <p className="text-ink-soft border-line mt-12 border-t pt-5 text-sm">
        <strong className="text-ink">{fact.figure[lang]}</strong> {fact.label[lang]}.
      </p>
    </div>
  );
}
