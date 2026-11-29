"use client";

import type { Language } from "@/domain/language";
import type { TtsSource } from "../client/api";
import { useSpeaker } from "../voice/Speaker";
import { SpeakerIcon, StopIcon } from "./icons";

type SpeakButtonProps = {
  id: string;
  text: string;
  language: Language;
  /** A clip the server already made for this text. */
  source?: TtsSource;
  label: string;
  stopLabel: string;
  tone?: "plain" | "onDark";
};

/** Every card and reply can be heard (CLAUDE.md section 9). */
export function SpeakButton({
  id,
  text,
  language,
  source,
  label,
  stopLabel,
  tone = "plain",
}: SpeakButtonProps) {
  const speaker = useSpeaker();
  const playing = speaker.playingKey === id;
  return (
    <button
      type="button"
      onClick={() => (playing ? speaker.stop() : speaker.play(id, source ?? { text, language }))}
      aria-label={playing ? stopLabel : label}
      aria-pressed={playing}
      className={`press inline-flex size-14 shrink-0 items-center justify-center rounded-full ${
        tone === "onDark"
          ? "bg-white/15 text-white hover:bg-white/25"
          : "bg-primary-soft text-primary hover:bg-primary/15"
      }`}
    >
      {playing ? <StopIcon className="size-6" /> : <SpeakerIcon className="size-7" />}
    </button>
  );
}
