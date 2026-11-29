import type { CaseState } from "@/domain/caseState";
import type { FactKey, FactValue } from "@/domain/facts";
import type { Evaluation } from "@/rules/types";

/** What a script may mention: only facts the family said, and clocks from the rules. */
export type ScriptContext = {
  victimName: string | null;
  accidentAt: string | null;
  admittedAt: string | null;
  place: string | null;
  vehicle: string | null;
  plate: { text: string; partial: boolean } | null;
  hasWitness: boolean;
  hospital: string | null;
  firNumber: string | null;
  policeStation: string | null;
  policeDeadline: string | null;
  farDeadline: string | null;
};

function said<K extends FactKey>(state: CaseState, key: K): FactValue<K> | null {
  const fact = state.facts[key];
  // A value we heard two ways is not repeated to an official until it is settled.
  if (!fact || fact.status === "conflicting") return null;
  return fact.value as FactValue<K>;
}

export function scriptContext(state: CaseState, evaluation: Evaluation): ScriptContext {
  const place = said(state, "accidentPlace");
  const plate = said(state, "offendingVehicleNumber");
  const clock = (id: Evaluation["clocks"][number]["id"]) =>
    evaluation.clocks.find((c) => c.id === id && c.severity !== "expired")?.deadline ?? null;
  return {
    victimName: said(state, "victimName"),
    accidentAt: said(state, "accidentTime"),
    admittedAt: said(state, "hospitalAdmissionTime"),
    place: place ? [place.area, place.city].filter(Boolean).join(", ") || null : null,
    vehicle: said(state, "offendingVehicleDescription"),
    plate: plate ? { text: plate, partial: plate.includes("*") } : null,
    hasWitness: state.witnesses.length > 0,
    hospital: said(state, "hospitalName"),
    firNumber: said(state, "firNumber"),
    policeStation: said(state, "policeStation"),
    policeDeadline: clock("pm_rahat_police_confirmation"),
    farDeadline: clock("hit_and_run_far_to_ceo"),
  };
}
