import { describe, expect, it } from "vitest";
import { compareValues, isEstablished, parseFactValue, sameValue } from "@/domain/facts";

describe("fact values", () => {
  it("accepts times without seconds and keeps the offset", () => {
    expect(parseFactValue("accidentTime", "2026-11-28T21:40+05:30")).toBe(
      "2026-11-28T21:40:00+05:30",
    );
    expect(parseFactValue("accidentTime", "kal raat")).toBeNull();
  });

  it("normalises vehicle numbers and keeps * for unknown characters", () => {
    expect(parseFactValue("offendingVehicleNumber", "ka 05-*")).toBe("KA05*");
    expect(parseFactValue("offendingVehicleNumber", "KA 05 ??")).toBeNull();
  });

  it("rejects values of the wrong type or outside the allowed set", () => {
    expect(parseFactValue("victimAge", "34")).toBeNull();
    expect(parseFactValue("victimAge", 34)).toBe(34);
    expect(parseFactValue("injurySeverity", "bad")).toBeNull();
    expect(parseFactValue("accidentPlace", {})).toBeNull();
  });

  it("treats the same moment in different offsets as the same time", () => {
    expect(sameValue("accidentTime", "2026-11-28T21:40:00+05:30", "2026-11-28T16:10:00Z")).toBe(
      true,
    );
    expect(sameValue("hospitalName", "  St John's  Hospital", "st john's hospital")).toBe(true);
  });

  it("only treats confirmed or clearly heard facts as established", () => {
    expect(isEstablished({ status: "confirmed", confidence: 0.2 })).toBe(true);
    expect(isEstablished({ status: "heard", confidence: 0.7 })).toBe(true);
    expect(isEstablished({ status: "heard", confidence: 0.69 })).toBe(false);
    expect(isEstablished({ status: "conflicting", confidence: 1 })).toBe(false);
    expect(isEstablished(undefined)).toBe(false);
  });
});

describe("compareValues", () => {
  it("treats times within 30 minutes as an update, further apart as a conflict", () => {
    expect(
      compareValues("accidentTime", "2026-11-28T21:40:00+05:30", "2026-11-28T21:55:00+05:30").kind,
    ).toBe("update");
    expect(
      compareValues("accidentTime", "2026-11-28T21:40:00+05:30", "2026-11-28T23:40:00+05:30").kind,
    ).toBe("conflict");
  });

  it("accepts a fuller plate that matches the partial one", () => {
    expect(compareValues("offendingVehicleNumber", "KA05*", "KA05AB1234")).toEqual({
      kind: "update",
      value: "KA05AB1234",
    });
    expect(compareValues("offendingVehicleNumber", "KA05AB1234", "KA05*")).toEqual({
      kind: "same",
    });
    expect(compareValues("offendingVehicleNumber", "KA05*", "MH12*").kind).toBe("conflict");
  });

  it("lets the case move on without calling it a contradiction", () => {
    expect(compareValues("firFiled", false, true).kind).toBe("update");
    expect(compareValues("firFiled", true, false).kind).toBe("conflict");
    expect(compareValues("offendingVehicleIdentified", "partial", "yes").kind).toBe("update");
    expect(compareValues("offendingVehicleIdentified", "yes", "no").kind).toBe("conflict");
    expect(compareValues("permanentDisabilityKnown", "unknown_yet", "yes").kind).toBe("update");
  });

  it("merges place details unless a part clashes", () => {
    expect(compareValues("accidentPlace", { city: "Bengaluru" }, { area: "Hosur Road" })).toEqual({
      kind: "update",
      value: { city: "Bengaluru", area: "Hosur Road" },
    });
    expect(compareValues("accidentPlace", { city: "Bengaluru" }, { city: "Mysuru" }).kind).toBe(
      "conflict",
    );
  });

  it("calls a different injury severity a conflict, so the user is asked", () => {
    expect(compareValues("injurySeverity", "grievous", "death").kind).toBe("conflict");
  });
});
