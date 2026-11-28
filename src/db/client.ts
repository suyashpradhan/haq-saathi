import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export type AppDatabase = BetterSQLite3Database<typeof schema>;
export type DatabaseHandle = { db: AppDatabase; close: () => void };

/** Docker sets DATABASE_PATH=/data/haq.db; local development uses ./data/haq.db. */
export function defaultDatabasePath(): string {
  return process.env.DATABASE_PATH?.trim() || join(process.cwd(), "data", "haq.db");
}

/** Opens SQLite, applies pending migrations, and returns a Drizzle handle. Pass ":memory:" in tests. */
export function openDatabase(path: string = defaultDatabasePath()): DatabaseHandle {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const sqlite = new Database(path);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") });
  return { db, close: () => sqlite.close() };
}

// One connection per server process; survives Next.js dev hot reloads.
const globalForDb = globalThis as typeof globalThis & { __haqDb?: DatabaseHandle };

export function getDatabase(): AppDatabase {
  globalForDb.__haqDb ??= openDatabase();
  return globalForDb.__haqDb.db;
}
