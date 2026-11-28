import { describe, expect, it } from "vitest";
import type { CaseState } from "@/domain/caseState";
import { reduceCase } from "@/domain/reducer";
import { MAX_ASKS_PER_FACT, nextQuestion, scoreMissingFact } from "@/planner/next";
import { evaluate } from "@/rules/evaluate";
import { asked, caseWith, created, ist, patch, patched } from "../support/builders";

const NOW = new Date(ist("2026-11-29", "03:00"));
const ask = (state: CaseState) => nextQuestion(evaluate(state, NOW), state);

describe("planner", () => {
  it("starts an empty case with the fact that gates the most money: is the other vehicle known?", () => {
    const state = reduceCase("c", [created()]);
    const evaluation = evaluate(state, NOW);
    const q = nextQuestion(evaluation, state);
    expect(q).toMatchObject({
      factKey: "offendingVehicleIdentified",
      isConfirmation: false,
      answerKind: "choice",
    });
    const vehicle = evaluation.missingFacts.find((m) => m.key === "offendingVehicleIdentified");
    expect(vehicle?.entitlementIds).toEqual(
      expect.arrayContaining(["pm_rahat", "hit_and_run", "no_fault_164", "mact_166"]),
    );
  });

  it("asks the accident time next, since free treatment hangs on it", () => {
    expect(ask(caseWith([patch("offendingVehicleIdentified", "no")]))?.factKey).toBe(
      "accidentTime",
    );
  });

  it("confirms a shaky money fact before asking anything new", () => {
    const state = caseWith([
      patch("offendingVehicleIdentified", "no"),
      patch("accidentTime", ist("2026-11-28", "21:40")),
      patch("injurySeverity", "grievous", 0.5, { quote: "shayad haddi tooti hai" }),
    ]);
    const q = ask(state);
    expect(q).toMatchObject({
      factKey: "injurySeverity",
      isConfirmation: true,
      reasonCode: "confirm_low_confidence",
      answerKind: "yes_no",
    });
    expect(q?.heard).toEqual({ value: "grievous", quote: "shayad haddi tooti hai" });
  });

  it("confirms a contradiction and offers both versions", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("injurySeverity", "grievous", 0.9, { quote: "pair toot gaya" })]),
      patched([patch("injurySeverity", "minor", 0.9, { quote: "halki chot" })]),
    ]);
    const q = ask(state);
    expect(q).toMatchObject({ factKey: "injurySeverity", reasonCode: "confirm_conflict" });
    expect(q?.heard?.previous).toEqual({ value: "grievous", quote: "pair toot gaya" });
  });

  it("never asks a fact that is already answered", () => {
    const state = caseWith([
      patch("accidentTime", ist("2026-11-28", "21:40")),
      patch("offendingVehicleIdentified", "no"),
    ]);
    const q = ask(state);
    expect(q?.factKey).not.toBe("accidentTime");
    expect(q?.factKey).not.toBe("offendingVehicleIdentified");
  });

  it("does not re-ask what the user said they do not know", () => {
    const base = [
      created(),
      patched([
        patch("accidentTime", ist("2026-11-28", "21:40")),
        patch("offendingVehicleIdentified", "no"),
      ]),
    ];
    const first = ask(reduceCase("c", base));
    expect(first).not.toBeNull();
    const afterUnknown = reduceCase("c", [
      ...base,
      patched([], { userSaidUnknown: [first!.factKey] }),
    ]);
    expect(ask(afterUnknown)?.factKey).not.toBe(first!.factKey);
  });

  it(`gives up on a fact after ${MAX_ASKS_PER_FACT} tries`, () => {
    const events = [
      created(),
      ...Array.from({ length: MAX_ASKS_PER_FACT }, () => asked("accidentTime")),
    ];
    expect(ask(reduceCase("c", events))?.factKey).not.toBe("accidentTime");
  });

  it("protects a running deadline before chasing bigger but unknowable money", () => {
    const state = caseWith([
      patch("offendingVehicleIdentified", "no"),
      patch("injurySeverity", "grievous"),
      patch("accidentTime", ist("2026-11-28", "21:40")),
      patch("hospitalAdmissionTime", ist("2026-11-29", "00:30")),
      patch("firFiled", false),
      patch("victimRole", "driver"),
      patch("victimVehicleType", "two_wheeler"),
      patch("victimIsRegisteredOwner", true),
      patch("victimVehicleInsured", true),
      patch("victimHasValidLicence", true),
    ]);
    const evaluation = evaluate(state, NOW);
    const disability = evaluation.missingFacts.find((m) => m.key === "permanentDisabilityKnown");
    const police = evaluation.missingFacts.find((m) => m.key === "policeConfirmationDone");
    expect(disability!.unlocksAmount).toBeGreaterThan(police!.unlocksAmount);
    expect(scoreMissingFact(police!)).toBeGreaterThan(scoreMissingFact(disability!));
    expect(nextQuestion(evaluation, state)).toMatchObject({
      factKey: "policeConfirmationDone",
      reasonCode: "protect_deadline",
    });
  });

  it("returns null when nothing is left worth asking", () => {
    const everything = caseWith([
      patch("offendingVehicleIdentified", "no"),
      patch("injurySeverity", "minor"),
      patch("accidentTime", ist("2026-11-28", "21:40")),
      patch("hospitalAdmissionTime", ist("2026-11-28", "22:30")),
      patch("policeConfirmationDone", true),
      patch("firFiled", true),
      patch("firNumber", "112/2026"),
      patch("policeStation", "Madiwala"),
      patch("victimName", "Ramesh Kumar"),
      patch("accidentPlace", { city: "Bengaluru", area: "Hosur Road" }),
      patch("hospitalName", "St John's"),
      patch("victimRole", "pedestrian"),
      patch("victimHasBankAccount", false),
    ]);
    expect(ask(everything)).toBeNull();
  });
});
