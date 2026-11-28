import { sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDatabase, type DatabaseHandle } from "@/db/client";
import {
  CaseNotFoundError,
  createEventStore,
  InvalidEventError,
  type EventStore,
} from "@/db/eventStore";
import { reduceCase } from "@/domain/reducer";
import { ist, patch, patched, T0 } from "../support/builders";

/** Drizzle wraps SQLite errors; the trigger's message is on the cause. */
function rootMessage(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    let current: unknown = error;
    while (current instanceof Error && current.cause instanceof Error) current = current.cause;
    return current instanceof Error ? current.message : String(current);
  }
  return "did not throw";
}

let handle: DatabaseHandle;
let store: EventStore;

beforeEach(() => {
  handle = openDatabase(":memory:");
  store = createEventStore(handle.db, () => new Date("2026-11-29T00:00:00Z"));
});
afterEach(() => handle.close());

describe("event store", () => {
  it("creates a case and replays its events in order", () => {
    const createdEvent = store.createCase({
      caseId: "case-1",
      at: T0,
      preferredLanguage: "hinglish",
    });
    expect(createdEvent).toMatchObject({ type: "CaseCreated", caseId: "case-1", seq: 1 });

    const appended = store.append("case-1", [
      patched([patch("victimAge", 34)], { turnId: "u1" }),
      patched([patch("firFiled", false)], { turnId: "u2", at: ist("2026-11-28", "23:00") }),
    ]);
    expect(appended.map((e) => e.seq)).toEqual([2, 3]);

    const events = store.load("case-1");
    expect(events.map((e) => e.type)).toEqual(["CaseCreated", "FactsPatched", "FactsPatched"]);
    const state = reduceCase("case-1", events);
    expect(state.facts.victimAge?.value).toBe(34);
    expect(state.preferredLanguage).toBe("hinglish");
  });

  it("writes nothing when any event in a batch is invalid", () => {
    store.createCase({ caseId: "case-1", at: T0 });
    const bad = patched([patch("victimAge", "thirty")]);
    expect(() => store.append("case-1", [patched([patch("victimAge", 34)]), bad])).toThrow(
      InvalidEventError,
    );
    expect(store.load("case-1")).toHaveLength(1);
  });

  it("only lets createCase write CaseCreated", () => {
    store.createCase({ caseId: "case-1", at: T0 });
    expect(() =>
      store.append("case-1", [{ type: "CaseCreated", at: T0, payload: { isDemo: false } }]),
    ).toThrow(InvalidEventError);
  });

  it("refuses unknown cases", () => {
    expect(() => store.load("nope")).toThrow(CaseNotFoundError);
    expect(() => store.append("nope", [patched([patch("victimAge", 34)])])).toThrow(
      CaseNotFoundError,
    );
    expect(store.hasCase("nope")).toBe(false);
  });

  it("blocks updates and deletes on the event log at the database level", () => {
    store.createCase({ caseId: "case-1", at: T0 });
    expect(rootMessage(() => handle.db.run(sql`UPDATE events SET type = 'X'`))).toMatch(
      /append-only/,
    );
    expect(rootMessage(() => handle.db.run(sql`DELETE FROM events`))).toMatch(/append-only/);
    expect(store.load("case-1")).toHaveLength(1);
  });
});
