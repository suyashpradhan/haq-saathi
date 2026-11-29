/** The small part of the Web Speech API we use. It is not in TypeScript's DOM types. */
type Alternative = { transcript: string };
type Result = { isFinal: boolean; length: number; [index: number]: Alternative };
export type RecognitionEvent = { resultIndex: number; results: ArrayLike<Result> };
export type RecognitionError = { error: string };

export interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionError) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionCtor = new () => Recognition;

export function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, RecognitionCtor | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Final words so far plus the words still being guessed. */
export function readTranscript(e: RecognitionEvent): { final: string; interim: string } {
  let final = "";
  let interim = "";
  for (let i = 0; i < e.results.length; i++) {
    const r = e.results[i];
    const text = r?.[0]?.transcript ?? "";
    if (r?.isFinal) final += text;
    else interim += text;
  }
  return { final: final.trim(), interim: interim.trim() };
}
