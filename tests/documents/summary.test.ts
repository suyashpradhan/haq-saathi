import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import type { CaseState } from "@/domain/caseState";
import { LANGUAGES } from "@/domain/language";
import { spokenSummaryTemplate, summarize } from "@/documents";
import { createCase, runSummary, runWitness, viewCase } from "@/pipeline";
import type { LLM } from "@/providers/llm";
import { PM_RAHAT } from "@/rules/entitlements";
import { formatInrShort } from "@/rules/money";
import type { Evaluation } from "@/rules/types";
import { rameshFullStory } from "../support/demoCase";
import { keylessDeps } from "../pipeline/support";

/** A model that always answers with the given JSON. */
const answering = (answer: unknown): LLM => ({
  name: "fixture",
  json: <T>(_prompt: unknown, schema: ZodType<T>) =>
    Promise.resolve({
      ok: true as const,
      value: schema.parse(answer),
      attempts: 1,
      provider: "fake",
    }),
});

describe("spoken summary", () => {
  let env: Awaited<ReturnType<typeof rameshFullStory>>["env"];
  let caseId = "";
  let state: CaseState;
  let evaluation: Evaluation;

  beforeAll(async () => {
    ({ env, caseId } = await rameshFullStory());
    ({ state, evaluation } = viewCase(env.deps, caseId));
  });
  afterAll(() => env.close());

  it("has a template in every language, with amounts from the rules", () => {
    for (const language of LANGUAGES) {
      const spoken = spokenSummaryTemplate(state, evaluation, language);
      expect(spoken).toContain(formatInrShort(PM_RAHAT.maxCover, language === "hi" ? "hi" : "en"));
      expect(spoken).toContain(
        formatInrShort(evaluation.totalMaxAmount, language === "hi" ? "hi" : "en"),
      );
    }
  });

  it("plays the cached demo answer, read in Sunita's Hinglish", async () => {
    const result = await runSummary(env.deps, { caseId });
    expect(result.summary.source).toBe("llm");
    expect(result.summary.language).toBe("hinglish");
    expect(result.summary.spoken).toContain("₹1.5 lakh");
  });

  it("falls back to the template when the model adds a number", async () => {
    const summary = await summarize(
      answering({ spoken: "Aapko ₹9 lakh milenge.", printable: "Owed ₹9,00,000." }),
      { state, evaluation, language: "hinglish" },
    );
    expect(summary.source).toBe("template");
    expect(summary.spoken).not.toContain("9 lakh");
  });

  it("falls back when the spoken text is far too long", async () => {
    const summary = await summarize(
      answering({ spoken: Array(150).fill("haan").join(" "), printable: "ok" }),
      { state, evaluation, language: "hinglish" },
    );
    expect(summary.source).toBe("template");
  });
});

describe("witness without a recording", () => {
  it("is allowed only in a demo, where the sample is what gets fingerprinted", async () => {
    const env = keylessDeps();
    const live = await createCase(env.deps, {});
    expect(await runWitness(env.deps, { caseId: live.caseId, durationSec: 3 })).toEqual({
      ok: false,
      reason: "no_recording",
    });

    const demo = await createCase(env.deps, { demo: { storyStart: new Date() } });
    const result = await runWitness(env.deps, { caseId: demo.caseId, durationSec: 34 });
    if (!result.ok) throw new Error(result.reason);
    expect(result.record.audioIsSample).toBe(true);
    expect(result.record.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.factsChanged.map((f) => f.source)).toContain("witness");
    env.close();
  });
});
