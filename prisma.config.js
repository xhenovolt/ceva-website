import "dotenv/config";
import { defineConfig } from "prisma/config";

// DIRECT_URL is used for migrations when the host gives a separate, unpooled address.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node prisma/seed.mjs" },
  // `prisma generate` runs on install and must work before a database exists.
  ...(url ? { datasource: { url } } : {}),
});
