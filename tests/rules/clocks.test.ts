import { describe, expect, it } from "vitest";
import { clockSeverity } from "@/rules/clocks";
import { evaluate } from "@/rules/evaluate";
import { PM_RAHAT } from "@/rules/entitlements";
import { caseWith, ist, patch } from "../support/builders";

const ACCIDENT = ist("2026-11-28", "21:40");
const ADMITTED = ist("2026-11-29", "00:30");
const HOUR = 60 * 60 * 1000;
const base = [patch("offendingVehicleIdentified", "no"), patch("accidentTime", ACCIDENT)];

function clock(state: Parameters<typeof evaluate>[0], now: Date, id: string) {
  return evaluate(state, now).clocks.find((c) => c.id === id);
}

describe("clocks", () => {
  it("runs the police confirmation clock from admission (standard hours)", () => {
    const now = new Date(ist("2026-11-29", "03:00"));
    const c = clock(
      caseWith([...base, patch("hospitalAdmissionTime", ADMITTED)]),
      now,
      "pm_rahat_police_confirmation",
    );
    expect(c?.deadline).toBe(
      new Date(Date.parse(ADMITTED) + PM_RAHAT.policeConfirmHours.standard * HOUR).toISOString(),
    );
    expect(c?.msRemaining).toBe(21.5 * HOUR);
    expect(c?.severity).toBe("warning");
  });

  it("gives the police longer when the injury is life-threatening", () => {
    const now = new Date(ist("2026-11-29", "03:00"));
    const state = caseWith([
      ...base,
      patch("hospitalAdmissionTime", ADMITTED),
      patch("injurySeverity", "life_threatening"),
    ]);
    const c = clock(state, now, "pm_rahat_police_confirmation");
    expect(c?.deadline).toBe(
      new Date(
        Date.parse(ADMITTED) + PM_RAHAT.policeConfirmHours.lifeThreatening * HOUR,
      ).toISOString(),
    );
    expect(c?.severity).toBe("info");
  });

  it("stops the police clock once confirmation is done", () => {
    const now = new Date(ist("2026-11-29", "03:00"));
    const state = caseWith([
      ...base,
      patch("hospitalAdmissionTime", ADMITTED),
      patch("policeConfirmationDone", true),
    ]);
    expect(clock(state, now, "pm_rahat_police_confirmation")).toBeUndefined();
  });

  it("shows an expired police clock rather than hiding it", () => {
    const now = new Date(ist("2026-11-30", "01:00"));
    const c = clock(
      caseWith([...base, patch("hospitalAdmissionTime", ADMITTED)]),
      now,
      "pm_rahat_police_confirmation",
    );
    expect(c?.severity).toBe("expired");
    expect(c?.msRemaining).toBeLessThan(0);
  });

  it("counts down to reaching hospital while admission is unknown, and stops at the deadline", () => {
    const soon = new Date(ist("2026-11-28", "23:40"));
    const c = clock(caseWith(base), soon, "pm_rahat_reach_hospital");
    expect(c?.msRemaining).toBe((PM_RAHAT.admissionWindowHours - 2) * HOUR);
    const late = new Date(Date.parse(ACCIDENT) + (PM_RAHAT.admissionWindowHours + 1) * HOUR);
    expect(clock(caseWith(base), late, "pm_rahat_reach_hospital")).toBeUndefined();
  });

  it("drops the treatment period clock once it is over", () => {
    const later = new Date(Date.parse(ACCIDENT) + (PM_RAHAT.coverDays * 24 + 1) * HOUR);
    expect(clock(caseWith(base), later, "pm_rahat_cover_window")).toBeUndefined();
  });

  it("starts a one-month First Accident Report clock for hit-and-run", () => {
    const now = new Date(ist("2026-11-29", "03:00"));
    const c = clock(caseWith(base), now, "hit_and_run_far_to_ceo");
    expect(c?.deadline).toBe(new Date(ist("2026-12-28", "21:40")).toISOString());
  });

  it("orders clocks by time left and grades severity", () => {
    const now = new Date(ist("2026-11-29", "03:00"));
    const clocks = evaluate(
      caseWith([...base, patch("hospitalAdmissionTime", ADMITTED)]),
      now,
    ).clocks;
    const remaining = clocks.map((c) => c.msRemaining);
    expect(remaining).toEqual([...remaining].sort((a, b) => a - b));
    expect(clockSeverity(0)).toBe("expired");
    expect(clockSeverity(6 * HOUR)).toBe("critical");
    expect(clockSeverity(6 * HOUR + 1)).toBe("warning");
    expect(clockSeverity(24 * HOUR + 1)).toBe("info");
  });
});
