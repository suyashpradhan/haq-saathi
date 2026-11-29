import { beforeAll, describe, expect, it } from "vitest";
import type { CaseState } from "@/domain/caseState";
import { emptyCaseState } from "@/domain/caseState";
import { LANGUAGES } from "@/domain/language";
import { PM_RAHAT } from "@/rules/entitlements";
import { evaluate } from "@/rules/evaluate";
import { formatInr } from "@/rules/money";
import { SCRIPT_IDS, type Evaluation } from "@/rules/types";
import { activeScriptIds, buildScript } from "@/scripts";
import { rameshAfterWitness } from "../support/demoCase";

describe("speak-for-me scripts", () => {
  let ramesh: { state: CaseState; evaluation: Evaluation };
  beforeAll(async () => {
    ramesh = await rameshAfterWitness();
  });

  it("fills the FIR script from what was said, with the partial plate and the witness", () => {
    const s = buildScript("police_fir_hit_and_run", ramesh.state, ramesh.evaluation, "hinglish");
    const text = s.lines.join(" ");
    expect(text).toContain("Ramesh Kumar");
    expect(text).toContain("Hosur Road, Bengaluru");
    expect(text).toContain("KA 05 se shuru");
    expect(text).toContain("gawah");
    expect(s.english.join(" ")).toContain("Its number started with KA 05.");
  });

  it("takes amounts and days only from the rules engine", () => {
    const s = buildScript("hospital_pm_rahat", ramesh.state, ramesh.evaluation, "en");
    expect(s.lines.join(" ")).toContain(
      `up to ${formatInr(PM_RAHAT.maxCover)} for ${PM_RAHAT.coverDays} days`,
    );
  });

  it("puts the police deadline from the running clock into the confirmation script", () => {
    const clock = ramesh.evaluation.clocks.find((c) => c.id === "pm_rahat_police_confirmation");
    expect(clock).toBeDefined();
    const s = buildScript("police_pm_rahat_confirm", ramesh.state, ramesh.evaluation, "en");
    expect(s.lines.join(" ")).toMatch(/The deadline is 30 Nov, 12:30\s?am\./i);
  });

  it("never invents a fact it was not told", () => {
    const state = { ...emptyCaseState("blank"), createdAt: "2026-11-29T02:40:00+05:30" };
    const evaluation = evaluate(state, new Date("2026-11-29T03:00:00+05:30"));
    for (const id of SCRIPT_IDS) {
      const s = buildScript(id, state, evaluation, "hinglish");
      const text = s.lines.join(" ");
      expect(text).not.toMatch(/Ramesh|Hosur|KA|undefined|null/);
    }
    expect(buildScript("police_fir_hit_and_run", state, evaluation, "en").lines[1]).toBe(
      "The injured person was hit.",
    );
  });

  it("has the same lines in every language, with English alongside", () => {
    for (const id of SCRIPT_IDS) {
      const counts = LANGUAGES.map(
        (l) => buildScript(id, ramesh.state, ramesh.evaluation, l).lines.length,
      );
      expect(new Set(counts).size).toBe(1);
      const s = buildScript(id, ramesh.state, ramesh.evaluation, "kn");
      expect(s.english).toHaveLength(s.lines.length);
    }
  });

  it("offers the scripts the urgent actions ask for, most urgent first", () => {
    expect(activeScriptIds(ramesh.evaluation)[0]).toBe("police_fir_hit_and_run");
  });
});
