import type { CaseState } from "@/domain/caseState";

/**
 * The demo story as steps the case screen plays one after another. Plain data
 * with no fixtures attached, so the browser can import it; tests check the
 * counts against the bundled story.
 */
export type DemoStep =
  | { kind: "turn"; index: number }
  | { kind: "witness"; index: number }
  | { kind: "diary"; index: number }
  | { kind: "papers" };

export const DEMO_COUNTS = { turns: 6, witnesses: 1, diary: 2 } as const;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const DEMO_STEPS: readonly DemoStep[] = [
  ...range(DEMO_COUNTS.turns).map((index) => ({ kind: "turn" as const, index })),
  ...range(DEMO_COUNTS.witnesses).map((index) => ({ kind: "witness" as const, index })),
  ...range(DEMO_COUNTS.diary).map((index) => ({ kind: "diary" as const, index })),
  { kind: "papers" },
];

function isDone(step: DemoStep, state: CaseState): boolean {
  switch (step.kind) {
    case "turn":
      return state.turns.filter((t) => t.inputMode === "demo").length > step.index;
    case "witness":
      return state.witnesses.length > step.index;
    case "diary":
      return state.diary.length > step.index;
    case "papers":
      return state.documents.length > 0;
  }
}

/**
 * The next step to play, read from the case itself, so a reload carries on
 * where it stopped. Equals DEMO_STEPS.length when the story is over.
 */
export function demoProgress(state: CaseState): number {
  const next = DEMO_STEPS.findIndex((step) => !isDone(step, state));
  return next === -1 ? DEMO_STEPS.length : next;
}
