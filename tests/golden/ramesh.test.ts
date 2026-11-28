import { describe, expect, it } from "vitest";
import type { DomainEvent } from "@/domain/events";
import { reduceCase } from "@/domain/reducer";
import { nextQuestion } from "@/planner/next";
import { evaluate } from "@/rules/evaluate";
import type { EntitlementId, EntitlementStatus } from "@/rules/types";
import { created, ist, patch, patched } from "../support/builders";

/**
 * CLAUDE.md section 10. Ramesh Kumar, 34, rides his own insured scooter with a
 * valid licence. A white truck hits him from behind on Hosur Road at about
 * 9:40 PM and does not stop. Admitted around 12:30 AM with a fractured leg.
 * His wife Sunita speaks Hinglish. A tea-stall owner saw "KA 05". No FIR yet.
 */
const NOW = new Date(ist("2026-11-29", "03:00"));

const sunita: DomainEvent[] = [
  created(ist("2026-11-29", "02:40")),
  patched(
    [
      patch("victimName", "Ramesh Kumar", 0.95, { quote: "mere husband Ramesh Kumar" }),
      patch("reporterRelation", "wife", 0.95, { quote: "main unki wife hoon" }),
      patch("accidentTime", ist("2026-11-28", "21:40"), 0.8, { quote: "raat ko 9:40 ke aas paas" }),
      patch("accidentPlace", { city: "Bengaluru", area: "Hosur Road" }, 0.9, {
        quote: "Hosur Road pe",
      }),
      patch("victimRole", "driver", 0.9, { quote: "woh apni scooty chala rahe the" }),
      patch("victimVehicleType", "two_wheeler", 0.9, { quote: "apni scooty" }),
      patch("offendingVehicleDescription", "white truck", 0.85, {
        quote: "ek safed truck ne peeche se maara",
      }),
      patch("offendingVehicleIdentified", "no", 0.8, { quote: "truck ruka nahi, bhaag gaya" }),
    ],
    { turnId: "u1", at: ist("2026-11-29", "02:41") },
  ),
  patched(
    [
      patch("hospitalAdmissionTime", ist("2026-11-29", "00:30"), 0.8, {
        quote: "saade baarah baje hospital laaye",
      }),
      patch("injurySeverity", "grievous", 0.9, {
        quote: "pair ki haddi toot gayi, doctor bole jaan ko khatra nahi",
      }),
    ],
    { turnId: "u2", at: ist("2026-11-29", "02:43") },
  ),
  patched(
    [
      patch("victimAge", 34, 0.95, { quote: "34 saal ke hain" }),
      patch("victimIsRegisteredOwner", true, 0.9, { quote: "scooty unke naam pe hai" }),
      patch("victimVehicleInsured", true, 0.85, { quote: "insurance hai" }),
      patch("victimHasValidLicence", true, 0.9, { quote: "licence hai unka" }),
    ],
    { turnId: "u3", at: ist("2026-11-29", "02:45") },
  ),
  patched([patch("firFiled", false, 0.95, { quote: "abhi FIR nahi hui" })], {
    turnId: "u4",
    at: ist("2026-11-29", "02:47"),
  }),
  patched([patch("victimHasBankAccount", true, 0.9, { quote: "SBI mein khata hai" })], {
    turnId: "u5",
    at: ist("2026-11-29", "02:49"),
    userSaidUnknown: ["pmsbyDebitSeen"],
  }),
];

const witness: DomainEvent[] = [
  {
    type: "WitnessRecorded",
    at: ist("2026-11-29", "02:55"),
    payload: {
      witnessId: "w1",
      recordedAt: ist("2026-11-29", "02:55"),
      durationSec: 38,
      sha256: "3f".repeat(32),
      language: "kn",
      transcript: "Bili truck, number KA 05 inda shuru aagittu, nillisalilla",
      translationEn: "A white truck, the number started with KA 05, it did not stop",
      event: "A white truck hit the scooter from behind and drove on without stopping.",
      vehicle: {
        type: "truck",
        colour: "white",
        make: null,
        numberPartial: "KA05*",
        direction: null,
        speedImpression: null,
      },
      witnessDetails: { nameIfGiven: null, phoneIfGiven: null, role: "tea stall owner" },
    },
  },
  patched(
    [
      patch("offendingVehicleIdentified", "partial", 0.85, {
        quote: "number KA 05 inda shuru aagittu",
      }),
      patch("offendingVehicleNumber", "KA 05*", 0.8, { quote: "KA 05 inda shuru aagittu" }),
    ],
    { turnId: "w1", source: "witness", at: ist("2026-11-29", "02:56") },
  ),
];

const EXPECTED: Record<EntitlementId, { status: EntitlementStatus; amountMax: number | null }> = {
  pm_rahat: { status: "pakka", amountMax: 150_000 },
  hit_and_run: { status: "ho_sakta_hai", amountMax: 50_000 },
  no_fault_164: { status: "ho_sakta_hai", amountMax: 250_000 },
  mact_166: { status: "ho_sakta_hai", amountMax: null },
  cpa_owner_driver: { status: "ho_sakta_hai", amountMax: 1_500_000 },
  pmsby: { status: "ho_sakta_hai", amountMax: 200_000 },
  interim_164a: { status: "ho_sakta_hai", amountMax: 100_000 },
};

describe("golden case: Ramesh (CLAUDE.md section 10)", () => {
  const state = reduceCase("ramesh", [...sunita, ...witness]);
  const evaluation = evaluate(state, NOW);

  it("produces exactly the expected statuses and amounts", () => {
    const actual = Object.fromEntries(
      evaluation.entitlements.map((e) => [e.id, { status: e.status, amountMax: e.amountMax }]),
    );
    expect(actual).toEqual(EXPECTED);
  });

  it("takes the partial plate from the witness without losing provenance", () => {
    expect(state.facts.offendingVehicleIdentified).toMatchObject({
      value: "partial",
      source: "witness",
      status: "heard",
    });
    expect(state.facts.offendingVehicleNumber).toMatchObject({
      value: "KA05*",
      sourceQuote: "KA 05 inda shuru aagittu",
    });
  });

  it("runs the 24-hour police confirmation clock from admission", () => {
    const police = evaluation.clocks.find((c) => c.id === "pm_rahat_police_confirmation");
    expect(police).toMatchObject({
      deadline: new Date(ist("2026-11-30", "00:30")).toISOString(),
      severity: "warning",
    });
    expect(police?.msRemaining).toBe(21.5 * 60 * 60 * 1000);
  });

  it("puts getting the FIR filed first, with the hit-and-run script", () => {
    expect(evaluation.actions[0]).toMatchObject({
      id: "file_fir",
      scriptId: "police_fir_hit_and_run",
    });
    expect(evaluation.actions.map((a) => a.id)).toEqual(
      expect.arrayContaining(["file_fir", "register_pm_rahat", "police_confirm_pm_rahat"]),
    );
  });

  it("asked to record the witness before the recording, and stops asking after", () => {
    const before = evaluate(reduceCase("ramesh", sunita), NOW);
    expect(before.actions.map((a) => a.id)).toContain("record_witness");
    expect(evaluation.actions.map((a) => a.id)).not.toContain("record_witness");
  });

  it("totals 'up to' ₹21 lakh, counting the motor claims once", () => {
    // 1.5L free treatment + 2.5L (largest motor claim) + 15L owner-driver cover + 2L PMSBY.
    expect(evaluation.totalMaxAmount).toBe(2_100_000);
  });

  it("does not re-ask the PMSBY debit Sunita was unsure about, and asks about police confirmation next", () => {
    const q = nextQuestion(evaluation, state);
    expect(q).toMatchObject({
      factKey: "policeConfirmationDone",
      reasonCode: "protect_deadline",
      answerKind: "yes_no",
    });
  });

  it("explains every 'Ho sakta hai' with what would make it Pakka", () => {
    for (const e of evaluation.entitlements.filter((x) => x.status === "ho_sakta_hai")) {
      expect(e.whatWouldConfirm?.en.length, e.id).toBeGreaterThan(0);
    }
    expect(
      evaluation.entitlements.find((e) => e.id === "hit_and_run")?.whatWouldConfirm?.en,
    ).toMatch(/not traced/);
    expect(
      evaluation.entitlements.find((e) => e.id === "cpa_owner_driver")?.whatWouldConfirm?.en,
    ).toMatch(/permanent disability/);
  });
});
