import { afterEach, describe, expect, it } from "vitest";
import { createCase, runConfirm, runTurn } from "@/pipeline";
import { keylessDeps } from "./support";

describe("Haan / Nahi taps", () => {
  let env = keylessDeps();
  afterEach(() => env.close());

  async function demoAfterFirstTurns(n: number) {
    env = keylessDeps();
    const { caseId } = await createCase(env.deps, { demo: { storyStart: new Date() } });
    for (let i = 0; i < n; i++) await runTurn(env.deps, { caseId, inputMode: "demo" });
    return caseId;
  }

  it("confirms a heard fact and keeps its value", async () => {
    const caseId = await demoAfterFirstTurns(1);
    const r = await runConfirm(env.deps, { caseId, factKey: "victimName", answer: "yes" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.facts.victimName).toMatchObject({ value: "Ramesh Kumar", status: "confirmed" });
    expect(r.state.turns.at(-2)).toMatchObject({ role: "user", text: "Haan" });
  });

  it("drops a heard fact on Nahi so it is asked again", async () => {
    const caseId = await demoAfterFirstTurns(1);
    const r = await runConfirm(env.deps, { caseId, factKey: "victimName", answer: "no" });
    expect(r.ok && r.state.facts.victimName).toBeFalsy();
  });

  it("answers an open yes/no question directly", async () => {
    const caseId = await demoAfterFirstTurns(1);
    const r = await runConfirm(env.deps, { caseId, factKey: "firFiled", answer: "no" });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.facts.firFiled).toMatchObject({
      value: false,
      confidence: 1,
      sourceQuote: "Nahi",
    });
    expect(r.question?.factKey).not.toBe("firFiled");
  });

  it("refuses a tap on a question that needs words", async () => {
    const caseId = await demoAfterFirstTurns(0);
    const r = await runConfirm(env.deps, { caseId, factKey: "victimAge", answer: "yes" });
    expect(r).toMatchObject({ ok: false, reason: "not_yes_no" });
  });
});

describe("demo pacing", () => {
  it("a tap between demo turns does not skip the next bundled line", async () => {
    const env = keylessDeps();
    const { caseId } = await createCase(env.deps, { demo: { storyStart: new Date() } });
    await runTurn(env.deps, { caseId, inputMode: "demo" });
    await runConfirm(env.deps, { caseId, factKey: "victimName", answer: "yes" });
    const second = await runTurn(env.deps, { caseId, inputMode: "demo" });
    expect(second.ok && second.transcript.text).toMatch(/^Nahi, abhi FIR nahi hui/);
    env.close();
  });
});
