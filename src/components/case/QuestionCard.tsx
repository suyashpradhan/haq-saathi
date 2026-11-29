"use client";

import type { Language } from "@/domain/language";
import type { Messages } from "@/i18n";
import type { CaseView } from "../client/api";
import { SpeakButton } from "../ui/SpeakButton";

type QuestionCardProps = {
  question: NonNullable<CaseView["question"]>;
  language: Language;
  disabled: boolean;
  m: Messages;
  onAnswer: (answer: "yes" | "no") => void;
};

/** The one thing we need to know next, big, with Haan / Nahi when it is a yes/no. */
export function QuestionCard({ question, language, disabled, m, onAnswer }: QuestionCardProps) {
  const yesNo = question.answerKind === "yes_no" || question.isConfirmation;
  return (
    <section
      aria-labelledby="question-title"
      className="animate-rise bg-primary-soft rounded-card p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="question-title" className="text-primary text-base font-semibold">
          {m.nextQuestion}
        </h2>
        <SpeakButton
          id={`question:${question.factKey}`}
          text={question.text}
          language={language}
          label={m.listen}
          stopLabel={m.stop}
        />
      </div>
      <p className="mt-1 text-2xl leading-snug font-semibold">{question.text}</p>
      {yesNo ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAnswer("yes")}
            className="press bg-pakka min-h-14 rounded-2xl text-xl font-bold text-white disabled:opacity-60"
          >
            {m.yes}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAnswer("no")}
            className="press bg-nahi min-h-14 rounded-2xl text-xl font-bold text-white disabled:opacity-60"
          >
            {m.no}
          </button>
        </div>
      ) : null}
    </section>
  );
}
