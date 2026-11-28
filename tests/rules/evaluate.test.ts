import { describe, expect, it } from "vitest";
import { reduceCase } from "@/domain/reducer";
import { evaluate } from "@/rules/evaluate";
import { CPA_OWNER_DRIVER, HIT_AND_RUN, NO_FAULT_164, PM_RAHAT } from "@/rules/entitlements";
import { formatInr, formatInrShort } from "@/rules/money";
import { Evaluation } from "@/rules/types";
import { caseWith, created, ist, patch } from "../support/builders";

const NOW = new Date(ist("2026-11-29", "03:00"));

describe("evaluate", () => {
  it("returns output that passes its own schema, for an empty case too", () => {
    expect(() => Evaluation.parse(evaluate(reduceCase("c", [created()]), NOW))).not.toThrow();
    const full = caseWith([
      patch("offendingVehicleIdentified", "partial"),
      patch("accidentTime", ist("2026-11-28", "21:40")),
    ]);
    expect(() => Evaluation.parse(evaluate(full, NOW))).not.toThrow();
  });

  it("is deterministic for the same state and time", () => {
    const state = caseWith([
      patch("offendingVehicleIdentified", "no"),
      patch("injurySeverity", "grievous"),
    ]);
    expect(evaluate(state, NOW)).toEqual(evaluate(state, NOW));
  });

  it("counts claims for the same harm once in the 'up to' total", () => {
    const state = caseWith([
      patch("offendingVehicleIdentified", "partial"),
      patch("injurySeverity", "grievous"),
      patch("victimRole", "driver"),
    ]);
    const motorClaimMax = Math.max(HIT_AND_RUN.amounts.grievous, NO_FAULT_164.amounts.grievous);
    // PM-RAHAT, the largest motor claim, owner-driver cover (still possible), PMSBY (still possible).
    const expected = PM_RAHAT.maxCover + motorClaimMax + CPA_OWNER_DRIVER.maxCover + 200_000;
    expect(evaluate(state, NOW).totalMaxAmount).toBe(expected);
  });

  it("leaves ruled-out entitlements out of the total", () => {
    const state = caseWith([
      patch("offendingVehicleIdentified", "no"),
      patch("injurySeverity", "minor"),
      patch("victimRole", "pedestrian"),
      patch("victimHasBankAccount", false),
    ]);
    const evaluation = evaluate(state, NOW);
    const ruledOut = evaluation.entitlements
      .filter((e) => e.status === "lagu_nahi")
      .map((e) => e.id);
    expect(ruledOut).toEqual(
      expect.arrayContaining([
        "hit_and_run",
        "no_fault_164",
        "mact_166",
        "cpa_owner_driver",
        "pmsby",
      ]),
    );
    expect(evaluation.totalMaxAmount).toBe(PM_RAHAT.maxCover);
  });
});

describe("money format", () => {
  it("uses Indian digit grouping and the rupee sign", () => {
    expect(formatInr(150_000)).toBe("₹1,50,000");
    expect(formatInr(1_500_000)).toBe("₹15,00,000");
    expect(formatInr(50_000)).toBe("₹50,000");
  });

  it("shortens to lakh in both languages", () => {
    expect(formatInrShort(150_000, "en")).toBe("₹1.5 lakh");
    expect(formatInrShort(1_500_000, "hi")).toBe("₹15 लाख");
    expect(formatInrShort(50_000, "en")).toBe("₹50,000");
  });
});
