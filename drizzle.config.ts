import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const configuredUrl = process.env.POSTGRES_DATABASE_URL ?? process.env.DATABASE_URL;
const migrationCommand = process.argv.some(argument => ["migrate", "push", "pull", "studio"].includes(argument));
let connectionString: string | undefined;
if (configuredUrl) {
  try {
    const protocol = new URL(configuredUrl).protocol;
    if (protocol === "postgres:" || protocol === "postgresql:") connectionString = configuredUrl;
    else if (migrationCommand) throw new Error("PostgreSQL migrations cannot use a non-PostgreSQL DATABASE_URL. Set POSTGRES_DATABASE_URL.");
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("PostgreSQL migrations")) throw error;
    if (migrationCommand) throw new Error("A valid PostgreSQL connection URL is required as POSTGRES_DATABASE_URL.");
  }
}
if (migrationCommand && !connectionString) {
  throw new Error("A PostgreSQL connection URL is required as POSTGRES_DATABASE_URL (or PostgreSQL DATABASE_URL).");
}

export default defineConfig({
  schema: "./drizzle/schema.ts",
  out: "./drizzle/postgres",
  dialect: "postgresql",
  ...(connectionString ? { dbCredentials: { url: connectionString } } : {}),
});
