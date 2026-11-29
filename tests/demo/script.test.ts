import { describe, expect, it } from "vitest";
import { demoStoryStart, RAMESH_DIARY, RAMESH_TURNS, RAMESH_WITNESS } from "@/demo";
import { DEMO_COUNTS, DEMO_STEPS, demoProgress } from "@/demo/script";
import { createCase, runClaimPack, viewCase } from "@/pipeline";
import { keylessDeps } from "../pipeline/support";
import { rameshFullStory } from "../support/demoCase";

describe("demo script", () => {
  it("has one step for every bundled line, then the papers", () => {
    expect(DEMO_COUNTS).toEqual({
      turns: RAMESH_TURNS.length,
      witnesses: RAMESH_WITNESS.length,
      diary: RAMESH_DIARY.length,
    });
    expect(DEMO_STEPS.map((s) => s.kind)).toEqual([
      ...Array<string>(RAMESH_TURNS.length).fill("turn"),
      "witness",
      "diary",
      "diary",
      "papers",
    ]);
  });

  it("reads where the story got to from the case, so a reload carries on", async () => {
    const fresh = keylessDeps();
    const { caseId: newCase } = await createCase(fresh.deps, {
      demo: { storyStart: demoStoryStart() },
    });
    expect(demoProgress(viewCase(fresh.deps, newCase).state)).toBe(0);
    fresh.close();

    const { env, caseId } = await rameshFullStory();
    const before = viewCase(env.deps, caseId).state;
    expect(demoProgress(before)).toBe(DEMO_STEPS.length - 1);
    await runClaimPack(env.deps, { caseId });
    expect(demoProgress(viewCase(env.deps, caseId).state)).toBe(DEMO_STEPS.length);
    env.close();
  });

  it("skips a step already played out of order and returns to the first one left", async () => {
    const { env, caseId } = await rameshFullStory();
    const state = viewCase(env.deps, caseId).state;
    // As if the first turn had never been played but everything after it had.
    const shuffled = { ...state, turns: state.turns.slice(2) };
    expect(demoProgress(shuffled)).toBe(DEMO_COUNTS.turns - 1);
    env.close();
  });
});
