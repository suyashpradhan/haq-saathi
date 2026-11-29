import { describe, expect, it } from "vitest";
import { readTranscript } from "@/components/voice/speechRecognition";
import { formatFactValue } from "@/i18n/factValue";
import { formatIstDateTime, readablePlate } from "@/i18n/format";

describe("display helpers", () => {
  it("reads a partial plate the way a person says it", () => {
    expect(readablePlate("KA05*")).toBe("KA 05");
    expect(formatFactValue("offendingVehicleNumber", "KA05*", "en")).toBe("KA 05…");
  });

  it("shows times in India time whatever the device clock says", () => {
    expect(formatIstDateTime("2026-11-28T16:10:00Z", "en")).toMatch(/28 Nov, 9:40\s?pm/i);
  });

  it("labels values in the UI language", () => {
    expect(formatFactValue("injurySeverity", "grievous", "hi")).toBe("गंभीर चोट");
    expect(formatFactValue("firFiled", false, "en")).toBe("no");
    expect(formatFactValue("accidentPlace", { area: "Hosur Road", city: "Bengaluru" }, "en")).toBe(
      "Hosur Road, Bengaluru",
    );
  });

  it("joins final and still-guessed words from live speech recognition", () => {
    const results = [
      Object.assign([{ transcript: "Mere husband ka " }], { isFinal: true }),
      Object.assign([{ transcript: "accident ho gaya" }], { isFinal: false }),
    ];
    expect(readTranscript({ resultIndex: 0, results })).toEqual({
      final: "Mere husband ka",
      interim: "accident ho gaya",
    });
  });
});
