"use client";

import type { Turn } from "@/domain/caseState";
import type { Language } from "@/domain/language";
import type { Messages } from "@/i18n";
import type { TtsSource } from "../client/api";
import { SpeakButton } from "../ui/SpeakButton";
import type { Progress } from "./useCaseSession";

type ConversationProps = {
  greeting: { text: string; language: Language } | null;
  turns: Turn[];
  voices: Record<string, TtsSource>;
  pendingText: string | null;
  thinking: boolean;
  /** How far the turn has got, for the waiting card's words. */
  progress?: Progress;
  /** The words are still appearing; the waiting card comes after. */
  typing?: boolean;
  m: Messages;
};

function Bubble({
  id,
  role,
  text,
  language,
  voice,
  via,
  m,
}: {
  id: string;
  role: "user" | "saathi";
  text: string;
  language: Language;
  voice?: TtsSource;
  /** How the words came in, when that is worth showing (Wispr Flow). */
  via?: string;
  m: Messages;
}) {
  const mine = role === "user";
  return (
    <li className={`animate-rise flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`flex max-w-[88%] items-start gap-2 rounded-3xl px-4 py-3 ${
          mine ? "bg-primary rounded-br-md text-white" : "bg-surface shadow-card rounded-bl-md"
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold ${mine ? "text-white" : "text-primary"}`}>
            {mine ? m.you : m.saathi}
            {via ? <span className="font-normal"> · {via}</span> : null}
          </p>
          <p
            className="mt-0.5 text-lg leading-relaxed break-words"
            lang={language === "kn" ? "kn" : undefined}
          >
            {text}
          </p>
        </div>
        <SpeakButton
          id={`turn:${id}`}
          text={text}
          language={language}
          {...(voice ? { source: voice } : {})}
          label={m.listen}
          stopLabel={m.stop}
          tone={mine ? "onDark" : "plain"}
        />
      </div>
    </li>
  );
}

/** The talk so far, as large bubbles; every line can be played again. */
export function Conversation({
  greeting,
  turns,
  voices,
  pendingText,
  thinking,
  progress = null,
  typing = false,
  m,
}: ConversationProps) {
  const stage =
    progress === "understood"
      ? m.stageChecking
      : progress === "sending" && !pendingText
        ? m.stageHearing
        : m.thinking;
  return (
    <ol className="flex flex-col gap-3" aria-label={m.saathi}>
      {greeting ? (
        <Bubble
          id="greeting"
          role="saathi"
          text={greeting.text}
          language={greeting.language}
          m={m}
        />
      ) : null}
      {turns.map((t) => (
        <Bubble
          key={t.turnId}
          id={t.turnId}
          role={t.role}
          text={t.text}
          language={t.language}
          {...(voices[t.turnId] ? { voice: voices[t.turnId] } : {})}
          {...(t.inputMode === "flow" ? { via: m.viaFlow } : {})}
          m={m}
        />
      ))}
      {pendingText ? (
        <li className="flex justify-end">
          <p className="bg-primary/80 max-w-[88%] rounded-3xl rounded-br-md px-4 py-3 text-lg leading-relaxed text-white">
            {pendingText}
            {typing ? (
              <span
                aria-hidden="true"
                className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-white align-middle"
              />
            ) : null}
          </p>
        </li>
      ) : null}
      {thinking && !typing ? (
        <li className="flex justify-start" aria-live="polite">
          <div className="bg-surface shadow-card w-3/4 rounded-3xl rounded-bl-md px-4 py-4">
            <p className="text-primary text-base font-semibold">{stage}</p>
            <div aria-hidden="true" className="mt-2 space-y-2">
              <div className="bg-line animate-shimmer h-4 rounded-full" />
              <div className="bg-line animate-shimmer h-4 w-2/3 rounded-full [animation-delay:200ms]" />
            </div>
          </div>
        </li>
      ) : null}
    </ol>
  );
}
