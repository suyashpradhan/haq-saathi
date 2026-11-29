import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Language } from "@/domain/language";
import type { TextToSpeech, TtsResult } from "./types";

const DIR = path.join(process.cwd(), "public", "voice");
const TYPES = { mp3: "audio/mpeg", wav: "audio/wav" } as const;

const clipId = (text: string, language: Language) =>
  createHash("sha256").update(`${language}\n${text.trim()}`).digest("hex").slice(0, 24);

/**
 * A small library of human voice clips. A line already recorded plays from
 * disk, so the demo sounds the same with or without a key. With
 * VOICE_RECORD=1, every clip the live voice makes is saved here: play the demo
 * once with a key and the keyless demo has Sarvam's voice too.
 */
export class RecordedTTS implements TextToSpeech {
  readonly name: TextToSpeech["name"];

  constructor(
    private readonly inner: TextToSpeech,
    private readonly record = process.env.VOICE_RECORD === "1",
  ) {
    this.name = inner.name;
  }

  async speak(text: string, language: Language): Promise<TtsResult> {
    const id = clipId(text, language);
    for (const [ext, mimeType] of Object.entries(TYPES)) {
      const file = path.join(DIR, `${id}.${ext}`);
      if (existsSync(file)) {
        return {
          kind: "audio",
          bytes: new Uint8Array(readFileSync(file)),
          mimeType,
          provider: "recorded",
        };
      }
    }

    const result = await this.inner.speak(text, language);
    if (this.record && result.kind === "audio") {
      const ext = result.mimeType === "audio/mpeg" ? "mp3" : "wav";
      mkdirSync(DIR, { recursive: true });
      writeFileSync(path.join(DIR, `${id}.${ext}`), result.bytes);
    }
    return result;
  }
}
