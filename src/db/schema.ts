import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const cases = sqliteTable("cases", {
  id: text("id").primaryKey(),
  createdAt: text("created_at").notNull(),
  isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
});

/** Append-only. Database triggers reject UPDATE and DELETE (see the migrations). */
export const events = sqliteTable(
  "events",
  {
    seq: integer("seq").primaryKey({ autoIncrement: true }),
    id: text("id").notNull().unique(),
    caseId: text("case_id")
      .notNull()
      .references(() => cases.id),
    type: text("type").notNull(),
    /** When it happened in the case (domain time). */
    at: text("at").notNull(),
    payload: text("payload", { mode: "json" }).notNull(),
    /** When it was written (audit time). */
    recordedAt: text("recorded_at").notNull(),
  },
  (t) => [index("events_case_seq_idx").on(t.caseId, t.seq)],
);
