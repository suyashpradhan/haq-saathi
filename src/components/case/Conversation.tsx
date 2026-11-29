"use client";

import type { Turn } from "@/domain/caseState";
import type { Language } from "@/domain/language";
import type { Messages } from "@/i18n";
import type { TtsSource } from "../client/api";
import { PlayIcon, StopIcon } from "../ui/icons";
import { useSpeaker } from "../voice/Speaker";
import type { Progress } from "./useCaseSession";

type ConversationProps = {
  greeting: { text: string; language: Language } | null;
  turns: Turn[];
  voices: Record<string, TtsSource>;
  pendingText: string | null;
  thinking: boolean;
  /** How far the turn has got, for the waiting line's words. */
  progress?: Progress;
  playLabel: string;
  m: Messages;
};

type Line = { id: string; role: "user" | "saathi"; text: string; language: Language; via?: string };

/** The one "Play reply" button, on the latest answer only. */
function PlayReply({ id, line, voice, label, stopLabel }: {
  id: string;
  line: Line;
  voice: TtsSource | undefined;
  label: string;
  stopLabel: string;
}) {
  const speaker = useSpeaker();
  const playing = speaker.playingKey === id;
  return (
    <button
      type="button"
      onClick={() =>
        playing ? speaker.stop() : speaker.play(id, voice ?? { text: line.text, language: line.language })
      }
      aria-pressed={playing}
      className="press text-primary hover:bg-primary-soft mt-1.5 -ml-2 inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-sm font-medium"
    >
      {playing ? <StopIcon className="size-3.5" /> : <PlayIcon className="size-3.5" />}
      {playing ? stopLabel : label}
    </button>
  );
}

function Message({ line, children, m }: { line: Line; children?: React.ReactNode; m: Messages }) {
  const mine = line.role === "user";
  const lang = line.language === "kn" ? "kn" : undefined;
  if (mine) {
    return (
      <li className="animate-rise flex flex-col items-end">
        <p className="text-ink-soft mb-1 text-xs font-medium">
          {m.you}
          {line.via ? ` · ${line.via}` : ""}
        </p>
        <p
          lang={lang}
          className="bg-canvas border-line max-w-[90%] rounded-xl rounded-tr-sm border px-3.5 py-2.5 break-words"
        >
          {line.text}
        </p>
      </li>
    );
  }
  return (
    <li className="animate-rise flex gap-2.5">
      <span
        aria-hidden="true"
        className="bg-primary mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white"
      >
        S
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-primary text-xs font-semibold">{m.saathi}</p>
        <p lang={lang} className="mt-0.5 break-words">
          {line.text}
        </p>
        {children}
      </div>
    </li>
  );
}

/** The talk so far: the family's words on the right, Saathi's on the left. */
export function Conversation({
  greeting,
  turns,
  voices,
  pendingText,
  thinking,
  progress = null,
  playLabel,
  m,
}: ConversationProps) {
  const stage =
    progress === "understood"
      ? m.stageChecking
      : progress === "sending" && !pendingText
        ? m.stageHearing
        : m.thinking;
  const lines: Line[] = [
    ...(greeting ? [{ id: "greeting", role: "saathi" as const, ...greeting }] : []),
    ...turns.map((t) => ({
      id: t.turnId,
      role: t.role,
      text: t.text,
      language: t.language,
      ...(t.inputMode === "flow" ? { via: m.viaFlow } : {}),
    })),
  ];
  const lastReply = thinking ? undefined : lines.findLast((l) => l.role === "saathi");

  return (
    <ol className="flex flex-col gap-5" aria-label={m.saathi}>
      {lines.map((line) => (
        <Message key={line.id} line={line} m={m}>
          {line === lastReply ? (
            <PlayReply
              id={`turn:${line.id}`}
              line={line}
              voice={voices[line.id]}
              label={playLabel}
              stopLabel={m.stop}
            />
          ) : null}
        </Message>
      ))}
      {pendingText ? (
        <li className="flex justify-end">
          <p className="bg-canvas border-line max-w-[90%] rounded-xl rounded-tr-sm border px-3.5 py-2.5 opacity-70">
            {pendingText}
          </p>
        </li>
      ) : null}
      {thinking ? (
        <li className="flex items-center gap-2.5" aria-live="polite">
          <span className="flex gap-1" aria-hidden="true">
            {[0, 150, 300].map((d) => (
              <span
                key={d}
                className="bg-primary animate-thinking size-1.5 rounded-full"
                style={{ animationDelay: `${d}ms` }}
              />
            ))}
          </span>
          <span className="text-ink-soft text-sm">{stage}</span>
        </li>
      ) : null}
    </ol>
  );
}
