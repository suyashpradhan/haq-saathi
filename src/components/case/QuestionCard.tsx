"use client";

import type { Messages } from "@/i18n";
import type { CaseView } from "../client/api";

type QuestionCardProps = {
  question: NonNullable<CaseView["question"]>;
  disabled: boolean;
  m: Messages;
  onAnswer: (answer: "yes" | "no") => void;
};

/** The one thing we need to know next, with Yes / No when it is a yes/no. */
export function QuestionCard({ question, disabled, m, onAnswer }: QuestionCardProps) {
  const yesNo = question.answerKind === "yes_no" || question.isConfirmation;
  return (
    <section
      aria-labelledby="question-title"
      className="animate-rise border-primary/25 bg-primary-soft/60 rounded-xl border p-4"
    >
      <h2
        id="question-title"
        className="text-primary text-xs font-semibold tracking-wide uppercase"
      >
        {m.nextQuestion}
      </h2>
      <p className="mt-1 text-base leading-snug font-semibold">{question.text}</p>
      {yesNo ? (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAnswer("yes")}
            className="press bg-pakka hover:bg-pakka/90 min-h-12 flex-1 rounded-lg px-6 text-sm font-semibold text-white disabled:opacity-60 lg:min-h-10 lg:flex-none"
          >
            {m.yes}
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onAnswer("no")}
            className="press border-line bg-surface hover:bg-canvas min-h-12 flex-1 rounded-lg border px-6 text-sm font-semibold disabled:opacity-60 lg:min-h-10 lg:flex-none"
          >
            {m.no}
          </button>
        </div>
      ) : null}
    </section>
  );
}
