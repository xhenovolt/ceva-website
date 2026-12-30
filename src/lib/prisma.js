import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getEnv } from "./env";

const store = globalThis;

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: getEnv("database").DATABASE_URL }),
  });
}

/** Shared Prisma client, reused across hot reloads in development. */
export const prisma = store.__cevaPrisma ?? createClient();

if (process.env.NODE_ENV !== "production") store.__cevaPrisma = prisma;
