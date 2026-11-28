import { describe, expect, it } from "vitest";
import type { DomainEvent } from "@/domain/events";
import { reduceCase } from "@/domain/reducer";
import { asked, created, ist, patch, patched, T0 } from "../support/builders";

const LATER = ist("2026-11-28", "23:00");

describe("reducer", () => {
  it("starts a fact as heard and keeps where it came from", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("victimAge", 34, 0.95, { quote: "unki umar 34 saal hai" })], { turnId: "u1" }),
    ]);
    expect(state.facts.victimAge).toMatchObject({
      key: "victimAge",
      value: 34,
      confidence: 0.95,
      status: "heard",
      source: "user",
      sourceTurnId: "u1",
      sourceQuote: "unki umar 34 saal hai",
      updatedAt: T0,
    });
    expect(state.eventCount).toBe(2);
  });

  it("marks a Haan/Nahi button answer as confirmed at once", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("firFiled", false, 0.5, { explicit: true })]),
    ]);
    expect(state.facts.firFiled).toMatchObject({
      value: false,
      status: "confirmed",
      confidence: 1,
    });
  });

  it("keeps the clearer words when the same value is said again more confidently", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("victimAge", 34, 0.5, { quote: "shayad 34" })], { turnId: "u1" }),
      patched([patch("victimAge", 34, 0.95, { quote: "34 saal ke hain" })], { turnId: "u2" }),
    ]);
    expect(state.facts.victimAge).toMatchObject({
      confidence: 0.95,
      sourceQuote: "34 saal ke hain",
      sourceTurnId: "u2",
    });
  });

  it("turns a contradiction into a conflicting fact instead of overwriting", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("injurySeverity", "grievous", 0.9, { quote: "pair toot gaya" })], {
        turnId: "u1",
      }),
      patched([patch("injurySeverity", "minor", 0.8, { quote: "bas halki chot hai" })], {
        turnId: "u2",
        at: LATER,
      }),
    ]);
    const fact = state.facts.injurySeverity;
    expect(fact).toMatchObject({
      value: "minor",
      status: "conflicting",
      sourceQuote: "bas halki chot hai",
    });
    expect(fact?.previous).toMatchObject({
      value: "grievous",
      status: "heard",
      sourceQuote: "pair toot gaya",
    });
  });

  it("honours the extractor's contradiction flag even for an otherwise compatible value", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("accidentTime", ist("2026-11-28", "21:40"))]),
      patched([
        patch("accidentTime", ist("2026-11-28", "21:50"), 0.9, { contradicts: "accidentTime" }),
      ]),
    ]);
    expect(state.facts.accidentTime?.status).toBe("conflicting");
  });

  it("updates without conflict when the new value only adds detail", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("offendingVehicleNumber", "KA05*")]),
      patched([patch("offendingVehicleNumber", "KA 05 AB 1234")]),
    ]);
    expect(state.facts.offendingVehicleNumber).toMatchObject({
      value: "KA05AB1234",
      status: "heard",
    });
  });

  it("confirming one side of a conflict settles it", () => {
    const events: DomainEvent[] = [
      created(),
      patched([patch("injurySeverity", "grievous")]),
      patched([patch("injurySeverity", "minor")]),
      { type: "FactConfirmed", at: LATER, payload: { key: "injurySeverity", value: "grievous" } },
    ];
    const fact = reduceCase("c", events).facts.injurySeverity;
    expect(fact).toMatchObject({ value: "grievous", status: "confirmed", confidence: 1 });
    expect(fact?.previous).toBeUndefined();
  });

  it("rejecting the new value restores the earlier one with its old status", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("injurySeverity", "grievous", 1, { explicit: true })]),
      patched([patch("injurySeverity", "minor")]),
      { type: "FactRejected", at: LATER, payload: { key: "injurySeverity", value: "minor" } },
    ]);
    expect(state.facts.injurySeverity).toMatchObject({ value: "grievous", status: "confirmed" });
  });

  it("rejecting the only value removes the fact", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("victimAge", 43, 0.5)]),
      { type: "FactRejected", at: LATER, payload: { key: "victimAge", value: 43 } },
    ]);
    expect(state.facts.victimAge).toBeUndefined();
  });

  it("remembers 'nahi pata' only for facts we do not have", () => {
    const state = reduceCase("c", [
      created(),
      patched([patch("victimAge", 34)], { userSaidUnknown: ["pmsbyDebitSeen", "victimAge"] }),
    ]);
    expect(state.saidUnknown).toEqual({ pmsbyDebitSeen: T0 });
  });

  it("tracks the pending question from the last saathi turn", () => {
    const state = reduceCase("c", [created(), asked("firFiled")]);
    expect(state.pendingQuestion).toMatchObject({ factKey: "firFiled", isConfirmation: false });
  });

  it("replies in the language last spoken, unless one was stated", () => {
    const userTurn: DomainEvent = {
      type: "TurnRecorded",
      at: T0,
      payload: { turnId: "u1", role: "user", text: "Mera naam Sunita hai", language: "hinglish" },
    };
    expect(reduceCase("c", [created(), userTurn]).preferredLanguage).toBe("hinglish");
    const stated = reduceCase("c", [
      created(),
      userTurn,
      patched([patch("preferredLanguage", "kn")]),
    ]);
    expect(stated.preferredLanguage).toBe("kn");
  });

  it("collects witnesses, diary entries and documents in order", () => {
    const state = reduceCase("c", [
      created(),
      {
        type: "WitnessRecorded",
        at: T0,
        payload: {
          witnessId: "w1",
          recordedAt: T0,
          durationSec: 42,
          sha256: "a".repeat(64),
          language: "kn",
          transcript: "Bili truck, KA 05",
          translationEn: "A white truck, KA 05",
          event: "A white truck hit the scooter and drove on.",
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
      {
        type: "DiaryNoted",
        at: LATER,
        payload: { entryId: "d1", text: "Police ne bola DAR bhej diya", language: "hinglish" },
      },
      {
        type: "DocumentGenerated",
        at: LATER,
        payload: { documentId: "doc1", kind: "hit_and_run_form_i" },
      },
    ]);
    expect(state.witnesses.map((w) => w.witnessId)).toEqual(["w1"]);
    expect(state.diary).toEqual([
      { entryId: "d1", text: "Police ne bola DAR bhej diya", language: "hinglish", at: LATER },
    ]);
    expect(state.documents[0]).toMatchObject({ kind: "hit_and_run_form_i", at: LATER });
  });

  it("skips a value that does not fit its key instead of crashing", () => {
    const state = reduceCase("c", [created(), patched([patch("victimAge", "thirty four")])]);
    expect(state.facts.victimAge).toBeUndefined();
  });

  it("is deterministic and does not mutate earlier states", () => {
    const events = [
      created(),
      patched([patch("victimAge", 34)]),
      patched([patch("victimAge", 35, 0.9)]),
    ];
    const first = reduceCase("c", events.slice(0, 2));
    const snapshot = JSON.stringify(first);
    reduceCase("c", events);
    expect(JSON.stringify(first)).toBe(snapshot);
    expect(reduceCase("c", events)).toEqual(reduceCase("c", events));
  });
});
