import { describe, expect, it } from "vitest";
import { ExtractorOutput, toFactPatches, UNGROUNDED_CONFIDENCE_CAP } from "@/extraction/schema";
import { witnessPatches } from "@/extraction/witness";
import { WitnessOutput } from "@/extraction/schema";

const utterance = "Raat ko 9:40 ke aas paas Hosur Road pe ek safed truck ne maara";

function output(facts: unknown[], userSaidUnknown: string[] = []) {
  return ExtractorOutput.parse({
    facts,
    userSaidUnknown,
    language: "hinglish",
    distressLevel: "low",
  });
}

describe("toFactPatches", () => {
  it("keeps grounded facts as they are", () => {
    const { patches } = toFactPatches(
      output([
        {
          key: "offendingVehicleDescription",
          value: "white truck",
          confidence: 0.85,
          quote: "ek safed truck ne maara",
        },
      ]),
      utterance,
    );
    expect(patches).toEqual([
      {
        key: "offendingVehicleDescription",
        value: "white truck",
        confidence: 0.85,
        quote: "ek safed truck ne maara",
      },
    ]);
  });

  it("caps confidence when the quote is not in what was said, so the user confirms it", () => {
    const { patches } = toFactPatches(
      output([{ key: "victimAge", value: 34, confidence: 0.95, quote: "34 saal ke hain" }]),
      utterance,
    );
    expect(patches[0]?.confidence).toBe(UNGROUNDED_CONFIDENCE_CAP);
  });

  it("drops values that break the per-key schema instead of repairing them", () => {
    const { patches, dropped } = toFactPatches(
      output([
        { key: "injurySeverity", value: "very bad", confidence: 0.9, quote: "Hosur Road pe" },
      ]),
      utterance,
    );
    expect(patches).toEqual([]);
    expect(dropped).toEqual([{ key: "injurySeverity", reason: "invalid_value" }]);
  });

  it("never stores a fact the user said they do not know", () => {
    const { patches } = toFactPatches(
      output(
        [{ key: "pmsbyDebitSeen", value: false, confidence: 0.5, quote: "Hosur Road pe" }],
        ["pmsbyDebitSeen"],
      ),
      utterance,
    );
    expect(patches).toEqual([]);
  });

  it("keeps the most confident of two patches for the same fact", () => {
    const { patches } = toFactPatches(
      output([
        { key: "accidentTime", value: "2026-11-28T21:00+05:30", confidence: 0.5, quote: "Raat ko" },
        {
          key: "accidentTime",
          value: "2026-11-28T21:40+05:30",
          confidence: 0.8,
          quote: "Raat ko 9:40 ke aas paas",
        },
      ]),
      utterance,
    );
    expect(patches).toHaveLength(1);
    expect(patches[0]?.confidence).toBe(0.8);
  });
});

describe("witnessPatches", () => {
  const transcript = "Bili lorry, number KA 05 inda shuru aagittu";
  const base = {
    transcriptClean: transcript,
    translationEn: "A white lorry, the number started with KA 05",
    event: null,
    witnessDetails: { nameIfGiven: null, phoneIfGiven: null, role: "tea stall owner" },
  };

  it("turns a partial plate into a partially identified vehicle", () => {
    const patches = witnessPatches(
      WitnessOutput.parse({
        ...base,
        vehicle: {
          type: "truck",
          colour: "white",
          make: null,
          numberPartial: "KA 05*",
          direction: null,
          speedImpression: null,
        },
        quotes: { numberPartial: "number KA 05 inda shuru aagittu", type: "Bili lorry" },
      }),
      transcript,
    );
    expect(patches.map((p) => [p.key, p.value])).toEqual([
      ["offendingVehicleNumber", "KA05*"],
      ["offendingVehicleIdentified", "partial"],
      ["offendingVehicleDescription", "white truck"],
    ]);
  });

  it("makes no fact from a detail without a quote from the recording", () => {
    const patches = witnessPatches(
      WitnessOutput.parse({
        ...base,
        vehicle: {
          type: "truck",
          colour: null,
          make: null,
          numberPartial: "KA05*",
          direction: null,
          speedImpression: null,
        },
        quotes: { numberPartial: "KA 05 AB 1234" },
      }),
      transcript,
    );
    expect(patches).toEqual([]);
  });
});
