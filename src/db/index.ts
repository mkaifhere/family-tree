import { drizzle as drizzleSqlite } from "drizzle-orm/better-sqlite3";
import { drizzle as drizzleLibsql } from "drizzle-orm/libsql";
import * as schema from "./schema";
import path from "path";

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;

// On Vercel (or anywhere TURSO_* env vars are set) we use Turso, a hosted SQLite-compatible database.
// Locally, with no env vars set, we fall back to a plain SQLite file on disk — same schema, same queries.
function createDb() {
  if (tursoUrl && tursoToken) {
    const { createClient } = require("@libsql/client");
    const client = createClient({ url: tursoUrl, authToken: tursoToken });
    return drizzleLibsql(client, { schema });
  }
  const Database = require("better-sqlite3");
  const dbPath = path.join(process.cwd(), "data", "familytree.db");
  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return drizzleSqlite(sqlite, { schema });
}

export const db = createDb();
export { schema };
