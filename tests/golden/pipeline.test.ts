import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CaseState } from "@/domain/caseState";
import { demoStoryStart, RAMESH_DIARY, RAMESH_TURNS, RAMESH_WITNESS } from "@/demo";
import { isGrounded } from "@/extraction/schema";
import { createCase, runDiary, runTurn, runWitness, viewCase } from "@/pipeline";
import type { EntitlementId, EntitlementStatus, Evaluation } from "@/rules/types";
import { keylessDeps } from "../pipeline/support";

/**
 * The whole demo through the real pipeline with no keys (CLAUDE.md section 10):
 * Sunita's six turns, the tea-stall witness, then two diary notes.
 */
const EXPECTED: Record<EntitlementId, EntitlementStatus> = {
  pm_rahat: "pakka",
  hit_and_run: "ho_sakta_hai",
  no_fault_164: "ho_sakta_hai",
  mact_166: "ho_sakta_hai",
  cpa_owner_driver: "ho_sakta_hai",
  pmsby: "ho_sakta_hai",
  interim_164a: "ho_sakta_hai",
};

const statuses = (e: Evaluation) => Object.fromEntries(e.entitlements.map((x) => [x.id, x.status]));

describe("golden pipeline: the Ramesh demo, keyless", () => {
  const env = keylessDeps();
  let caseId = "";
  const replySources: string[] = [];
  const questionsAsked: (string | null)[] = [];
  let afterIntake: { state: CaseState; evaluation: Evaluation };
  let afterWitness: { state: CaseState; evaluation: Evaluation };
  let afterDiary: { state: CaseState; evaluation: Evaluation };

  beforeAll(async () => {
    const created = await createCase(env.deps, { demo: { storyStart: demoStoryStart() } });
    caseId = created.caseId;
    for (const turn of RAMESH_TURNS) {
      env.at(turn.atMinute);
      const r = await runTurn(env.deps, { caseId, inputMode: "demo" });
      if (!r.ok) throw new Error(`turn ${turn.id} failed: ${r.message}`);
      replySources.push(r.reply.source);
      questionsAsked.push(r.question?.factKey ?? null);
    }
    afterIntake = viewCase(env.deps, caseId);

    const g = RAMESH_WITNESS[0];
    env.at(g.atMinute);
    const w = await runWitness(env.deps, {
      caseId,
      audio: { bytes: new TextEncoder().encode("demo witness audio"), mimeType: "audio/webm" },
      durationSec: g.durationSec,
    });
    if (!w.ok) throw new Error(w.message);
    afterWitness = { state: w.state, evaluation: w.evaluation };

    for (const d of RAMESH_DIARY) {
      env.at(d.atMinute);
      const r = await runDiary(env.deps, { caseId });
      if (!r.ok) throw new Error(r.message);
      afterDiary = { state: r.state, evaluation: r.evaluation };
    }
  });
  afterAll(() => env.close());

  it("asks the question each cached reply was written for", () => {
    expect(questionsAsked).toEqual(RAMESH_TURNS.map((t) => t.reply?.question ?? null));
    expect(replySources).toEqual(RAMESH_TURNS.map(() => "llm"));
  });

  it("grounds every cached quote in the words that were said", () => {
    for (const t of [...RAMESH_TURNS, ...RAMESH_DIARY]) {
      for (const f of t.extraction.facts)
        expect(isGrounded(f.quote, t.transcript), `${t.id} ${f.key}`).toBe(true);
    }
    for (const quote of Object.values(RAMESH_WITNESS[0].output.quotes)) {
      expect(isGrounded(quote, RAMESH_WITNESS[0].transcript)).toBe(true);
    }
  });

  it("knows the core facts after Sunita's story", () => {
    const f = afterIntake.state.facts;
    expect(f.victimName?.value).toBe("Ramesh Kumar");
    expect(f.victimAge?.value).toBe(34);
    expect(f.injurySeverity?.value).toBe("grievous");
    expect(f.firFiled?.value).toBe(false);
    expect(f.offendingVehicleIdentified?.value).toBe("no");
    expect(f.policeConfirmationDone).toBeUndefined();
    expect(afterIntake.evaluation.entitlements.find((e) => e.id === "pm_rahat")?.status).toBe(
      "pakka",
    );
  });

  it("matches the expected outcome once the witness is recorded", () => {
    expect(statuses(afterWitness.evaluation)).toEqual(EXPECTED);
    const f = afterWitness.state.facts;
    expect(f.offendingVehicleNumber).toMatchObject({ value: "KA05*", source: "witness" });
    expect(f.offendingVehicleIdentified).toMatchObject({ value: "partial", source: "witness" });
    expect(afterWitness.state.witnesses[0]?.sha256).toMatch(/^[0-9a-f]{64}$/);
    const actions = afterWitness.evaluation.actions.map((a) => a.id);
    expect(actions).toContain("file_fir");
    expect(actions).not.toContain("record_witness");
    expect(afterWitness.evaluation.clocks.map((c) => c.id)).toContain(
      "pm_rahat_police_confirmation",
    );
  });

  it("closes the FIR and police-confirmation items after the diary notes", () => {
    const f = afterDiary.state.facts;
    expect(f.firFiled?.value).toBe(true);
    expect(f.firNumber?.value).toBe("0412/2026");
    expect(afterDiary.state.diary).toHaveLength(2);
    expect(afterDiary.evaluation.actions.map((a) => a.id)).not.toContain("file_fir");
    expect(afterDiary.evaluation.clocks.map((c) => c.id)).not.toContain(
      "pm_rahat_police_confirmation",
    );
  });
});
