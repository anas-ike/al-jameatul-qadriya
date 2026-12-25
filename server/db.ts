import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;
let _client: ReturnType<typeof postgres> | null = null;

function postgresConnectionString() {
  const value = process.env.POSTGRES_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!value) return null;
  let protocol = "";
  try { protocol = new URL(value).protocol; } catch { throw new Error("Database URL is invalid."); }
  if (protocol !== "postgres:" && protocol !== "postgresql:") {
    throw new Error("The application now requires a PostgreSQL URL in POSTGRES_DATABASE_URL (or DATABASE_URL).");
  }
  return value;
}

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db) {
    try {
      const connectionString = postgresConnectionString();
      if (!connectionString) return null;
      _client = postgres(connectionString, { max: 10, connect_timeout: 5, idle_timeout: 60 });
      _db = drizzle(_client, { schema });
    } catch {
      console.warn("[Database] PostgreSQL configuration is missing or invalid; configure POSTGRES_DATABASE_URL.");
      _db = null;
    }
  }
  return _db;
}

export async function closeDb() {
  const client = _client;
  _client = null;
  _db = null;
  if (client) await client.end({ timeout: 5 });
}
