import { randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import type { z } from "zod";
import { DomainEvent, StoredEvent, type DomainEventInput } from "@/domain/events";
import type { Language } from "@/domain/language";
import type { AppDatabase } from "./client";
import { cases, events } from "./schema";

export class CaseNotFoundError extends Error {
  constructor(readonly caseId: string) {
    super(`case not found: ${caseId}`);
    this.name = "CaseNotFoundError";
  }
}

export class InvalidEventError extends Error {
  constructor(readonly issues: z.core.$ZodIssue[]) {
    super(`invalid event: ${issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    this.name = "InvalidEventError";
  }
}

export type CreateCaseInput = {
  caseId?: string;
  at: string;
  isDemo?: boolean;
  preferredLanguage?: Language;
  clockOffsetMs?: number;
};

export type EventStore = {
  createCase(input: CreateCaseInput): StoredEvent;
  /** Appends events in order, all or nothing. Every event is validated first. */
  append(caseId: string, events: readonly DomainEventInput[]): StoredEvent[];
  /** All events for a case, in the order they were written. */
  load(caseId: string): StoredEvent[];
  hasCase(caseId: string): boolean;
};

function validate(input: DomainEventInput): DomainEvent {
  const result = DomainEvent.safeParse(input);
  if (!result.success) throw new InvalidEventError(result.error.issues);
  return result.data;
}

export function createEventStore(db: AppDatabase, now: () => Date = () => new Date()): EventStore {
  const hasCase = (caseId: string) =>
    db.select({ id: cases.id }).from(cases).where(eq(cases.id, caseId)).get() !== undefined;

  const insert = (
    tx: Pick<AppDatabase, "insert">,
    caseId: string,
    event: DomainEvent,
  ): StoredEvent => {
    const id = randomUUID();
    const row = tx
      .insert(events)
      .values({
        id,
        caseId,
        type: event.type,
        at: event.at,
        payload: event.payload,
        recordedAt: now().toISOString(),
      })
      .returning({ seq: events.seq })
      .get();
    return { ...event, id, caseId, seq: row.seq };
  };

  return {
    hasCase,

    createCase(input) {
      const caseId = input.caseId ?? randomUUID();
      const created = validate({
        type: "CaseCreated",
        at: input.at,
        payload: {
          isDemo: input.isDemo ?? false,
          clockOffsetMs: input.clockOffsetMs ?? 0,
          ...(input.preferredLanguage ? { preferredLanguage: input.preferredLanguage } : {}),
        },
      });
      return db.transaction((tx) => {
        tx.insert(cases)
          .values({ id: caseId, createdAt: input.at, isDemo: input.isDemo ?? false })
          .run();
        return insert(tx, caseId, created);
      });
    },

    append(caseId, inputs) {
      const valid = inputs.map(validate);
      if (valid.some((e) => e.type === "CaseCreated")) {
        throw new InvalidEventError([
          {
            code: "custom",
            path: ["type"],
            message: "CaseCreated is written only by createCase",
            input: undefined,
          },
        ]);
      }
      if (!hasCase(caseId)) throw new CaseNotFoundError(caseId);
      return db.transaction((tx) => valid.map((event) => insert(tx, caseId, event)));
    },

    load(caseId) {
      if (!hasCase(caseId)) throw new CaseNotFoundError(caseId);
      const rows = db
        .select()
        .from(events)
        .where(eq(events.caseId, caseId))
        .orderBy(asc(events.seq))
        .all();
      return rows.map((row) =>
        StoredEvent.parse({
          id: row.id,
          caseId: row.caseId,
          seq: row.seq,
          type: row.type,
          at: row.at,
          payload: row.payload,
        }),
      );
    },
  };
}
