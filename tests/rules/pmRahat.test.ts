import { describe, expect, it } from "vitest";
import { evaluate } from "@/rules/evaluate";
import { PM_RAHAT } from "@/rules/entitlements";
import { caseWith, ist, patch } from "../support/builders";
import { result } from "./support";

const ACCIDENT = ist("2026-11-28", "21:40");
const NOW = new Date(ist("2026-11-29", "03:00"));
const HOUR = 60 * 60 * 1000;

function after(hours: number, minutes = 0): string {
  return new Date(Date.parse(ACCIDENT) + hours * HOUR + minutes * 60_000).toISOString();
}

const truckCase = [patch("offendingVehicleIdentified", "no"), patch("accidentTime", ACCIDENT)];

describe("PM-RAHAT free treatment", () => {
  it("is Pakka when admitted within the window", () => {
    const r = result(
      evaluate(caseWith([...truckCase, patch("hospitalAdmissionTime", after(2, 50))]), NOW),
      "pm_rahat",
    );
    expect(r.status).toBe("pakka");
    expect(r.amountMax).toBe(PM_RAHAT.maxCover);
    expect(r.amountText.en).toContain("₹1,50,000");
    expect(r.factsUsed).toEqual(expect.arrayContaining(["accidentTime", "hospitalAdmissionTime"]));
  });

  it("still counts at exactly the window boundary", () => {
    const state = caseWith([
      ...truckCase,
      patch("hospitalAdmissionTime", after(PM_RAHAT.admissionWindowHours)),
    ]);
    expect(result(evaluate(state, NOW), "pm_rahat").status).toBe("pakka");
  });

  it("does not apply one minute past the window, and says why", () => {
    const state = caseWith([
      ...truckCase,
      patch("hospitalAdmissionTime", after(PM_RAHAT.admissionWindowHours, 1)),
    ]);
    const r = result(evaluate(state, NOW), "pm_rahat");
    expect(r.status).toBe("lagu_nahi");
    expect(r.reason.en).toMatch(/more than 24 hours/);
    expect(r.whatWouldConfirm).toBeNull();
  });

  it("is Ho sakta hai while the admission time is unknown, and says what is needed", () => {
    const r = result(evaluate(caseWith(truckCase), NOW), "pm_rahat");
    expect(r.status).toBe("ho_sakta_hai");
    expect(r.whatWouldConfirm?.en).toContain("the time they reached hospital");
  });

  it("asks for a yes/no confirmation when a time was heard unclearly", () => {
    const state = caseWith([...truckCase, patch("hospitalAdmissionTime", after(3), 0.5)]);
    const r = result(evaluate(state, NOW), "pm_rahat");
    expect(r.status).toBe("ho_sakta_hai");
    expect(r.whatWouldConfirm?.en).toContain("Confirm with yes or no");
  });

  it("does not decide when admission is before the accident (a hearing mistake)", () => {
    const state = caseWith([...truckCase, patch("hospitalAdmissionTime", after(-2))]);
    expect(result(evaluate(state, NOW), "pm_rahat").status).toBe("ho_sakta_hai");
  });

  it("needs to know a motor vehicle was involved", () => {
    const state = caseWith([
      patch("victimVehicleType", "bicycle"),
      patch("accidentTime", ACCIDENT),
      patch("hospitalAdmissionTime", after(1)),
    ]);
    expect(result(evaluate(state, NOW), "pm_rahat").status).toBe("ho_sakta_hai");
    const ownScooter = caseWith([
      patch("victimVehicleType", "two_wheeler"),
      patch("accidentTime", ACCIDENT),
      patch("hospitalAdmissionTime", after(1)),
    ]);
    expect(result(evaluate(ownScooter, NOW), "pm_rahat").status).toBe("pakka");
  });

  it("explains that a non-scheme hospital only gives stabilisation", () => {
    const state = caseWith([
      ...truckCase,
      patch("hospitalAdmissionTime", after(1)),
      patch("hospitalIsDesignated", false),
    ]);
    const r = result(evaluate(state, NOW), "pm_rahat");
    expect(r.status).toBe("ho_sakta_hai");
    expect(r.whatWouldConfirm?.en).toMatch(/only stabilisation is free/);
  });
});
