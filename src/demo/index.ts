import type { DemoFixtures } from "@/providers/select";
import type { FixtureTranscript } from "@/providers/stt";
import { RAMESH_DIARY, RAMESH_WITNESS } from "./evidence";
import { DEMO_STORY_START, RAMESH_TURNS } from "./ramesh";
import { RAMESH_SUMMARY } from "./summary";

/**
 * Keyless demo mode: the Ramesh case as bundled transcripts (by position) and
 * cached model answers (by fixture key), fed through the same pipeline.
 */
function build(): DemoFixtures {
  const transcripts = new Map<string, FixtureTranscript>();
  const answers = new Map<string, unknown>();

  RAMESH_TURNS.forEach((turn, i) => {
    transcripts.set(`turn:${i}`, { id: turn.id, text: turn.transcript, language: turn.language });
    answers.set(`extract:${turn.id}`, turn.extraction);
    if (turn.reply) {
      answers.set(`reply:${turn.id}:${turn.reply.question ?? "none"}`, {
        speech: turn.reply.speech,
        display: turn.reply.display,
      });
    }
  });
  RAMESH_WITNESS.forEach((w, i) => {
    transcripts.set(`witness:${i}`, {
      id: w.id,
      text: w.transcript,
      language: w.language,
      durationSec: w.durationSec,
    });
    answers.set(`witness:${w.id}`, w.output);
  });
  RAMESH_DIARY.forEach((d, i) => {
    transcripts.set(`diary:${i}`, { id: d.id, text: d.transcript, language: d.language });
    answers.set(`extract:${d.id}`, d.extraction);
  });
  answers.set(RAMESH_SUMMARY.key, RAMESH_SUMMARY.output);
  return { transcripts, answers };
}

export const DEMO_FIXTURES: DemoFixtures = build();
export const demoStoryStart = () => new Date(DEMO_STORY_START);
export { DEMO_STORY_START, RAMESH_TURNS } from "./ramesh";
export { RAMESH_DIARY, RAMESH_WITNESS } from "./evidence";
export { RAMESH_SUMMARY } from "./summary";
