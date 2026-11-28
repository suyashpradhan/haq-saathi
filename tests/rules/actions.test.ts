import { describe, expect, it } from "vitest";
import { evaluate } from "@/rules/evaluate";
import { caseWith, ist, patch } from "../support/builders";

const ACCIDENT = ist("2026-11-28", "21:40");
const NOW = new Date(ist("2026-11-29", "03:00"));
const ids = (specs: Parameters<typeof caseWith>[0], now = NOW) =>
  evaluate(caseWith(specs), now).actions.map((a) => a.id);

describe("urgent actions", () => {
  it("puts reaching hospital first while that clock is running", () => {
    const soon = new Date(ist("2026-11-28", "22:30"));
    expect(
      ids([patch("offendingVehicleIdentified", "no"), patch("accidentTime", ACCIDENT)], soon)[0],
    ).toBe("reach_hospital");
  });

  it("asks for the hit-and-run FIR script when the vehicle is not fully known", () => {
    const actions = evaluate(
      caseWith([patch("offendingVehicleIdentified", "partial")]),
      NOW,
    ).actions;
    expect(actions.find((a) => a.id === "file_fir")?.scriptId).toBe("police_fir_hit_and_run");
    expect(actions.find((a) => a.id === "record_witness")).toBeDefined();
  });

  it("drops the FIR action once it is filed, and adds the report request", () => {
    const list = ids([
      patch("offendingVehicleIdentified", "no"),
      patch("accidentTime", ACCIDENT),
      patch("firFiled", true),
    ]);
    expect(list).not.toContain("file_fir");
    expect(list).toContain("request_far");
  });

  it("moves an about-to-expire police confirmation to the top", () => {
    const admitted = ist("2026-11-29", "00:30");
    const late = new Date(ist("2026-11-29", "21:00"));
    const list = ids(
      [
        patch("offendingVehicleIdentified", "no"),
        patch("accidentTime", ACCIDENT),
        patch("hospitalAdmissionTime", admitted),
      ],
      late,
    );
    expect(list[0]).toBe("police_confirm_pm_rahat");
  });

  it("does not ask to record a witness once one is recorded", () => {
    const witness = {
      type: "WitnessRecorded" as const,
      at: NOW.toISOString(),
      payload: {
        witnessId: "w1",
        recordedAt: NOW.toISOString(),
        durationSec: 30,
        sha256: "b".repeat(64),
        language: "kn" as const,
        transcript: "x",
        translationEn: "x",
        event: null,
        vehicle: {
          type: null,
          colour: null,
          make: null,
          numberPartial: null,
          direction: null,
          speedImpression: null,
        },
        witnessDetails: { nameIfGiven: null, phoneIfGiven: null, role: null },
      },
    };
    const actions = evaluate(
      caseWith([patch("offendingVehicleIdentified", "partial")], [witness]),
      NOW,
    ).actions;
    expect(actions.map((a) => a.id)).not.toContain("record_witness");
  });
});
