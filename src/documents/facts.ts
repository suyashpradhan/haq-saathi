import type { CaseState } from "@/domain/caseState";
import type { FactKey, FactValue } from "@/domain/facts";
import { readablePlate } from "@/i18n/format";
import { formatFactValue } from "@/i18n/factValue";

/** A fact as it may go on paper: heard or confirmed, never one we heard two ways. */
export function onPaper<K extends FactKey>(state: CaseState, key: K): FactValue<K> | null {
  const fact = state.facts[key];
  if (!fact || fact.status === "conflicting") return null;
  return fact.value as FactValue<K>;
}

/** The fact in plain English for a form, or null for a blank line. */
export function paperText(state: CaseState, key: FactKey): string | null {
  if (key === "accidentPlace") return placeText(state);
  const value = onPaper(state, key);
  if (value === null) return null;
  if (key === "offendingVehicleNumber" && typeof value === "string") {
    return value.includes("*") ? `${readablePlate(value)} (only the start was seen)` : value;
  }
  return formatFactValue(key, value, "en") || null;
}

/** "Hosur Road, Bengaluru, Karnataka". */
export function placeText(state: CaseState): string | null {
  const place = onPaper(state, "accidentPlace");
  if (!place) return null;
  return [place.area, place.city, place.state].filter(Boolean).join(", ") || null;
}

const PAPER_TIME = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "28 November 2026, 9:40 pm" in India time: a form needs the year. */
export function timeText(iso: string | null): string | null {
  return iso ? PAPER_TIME.format(new Date(iso)) : null;
}

export const FILL_BY_HAND = "Fill by hand";
