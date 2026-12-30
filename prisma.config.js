import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: [".env.local", ".env"], quiet: true });

// Migrations need Neon's direct connection, not the pooled one.
// The longer timeout gives a sleeping Neon database time to wake up.
function migrationUrl() {
  const value = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!value) return undefined;
  const parsed = new URL(value);
  parsed.searchParams.set("connect_timeout", "30");
  return parsed.toString();
}

const url = migrationUrl();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node prisma/seed.mjs" },
  // `prisma generate` runs on install and must work before a database exists.
  ...(url ? { datasource: { url } } : {}),
});
