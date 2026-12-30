import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getEnv } from "./env";
import { retryRead } from "./retry";

const store = globalThis;

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: getEnv("database").DATABASE_URL,
      // Let go of idle connections before the database or the network drops them.
      idleTimeoutMillis: 5000,
      keepAlive: true,
    }),
    // The database sleeps when idle and may be far away, so allow slow steps to finish.
    transactionOptions: { maxWait: 10_000, timeout: 20_000 },
  }).$extends({ query: { $allModels: { $allOperations: retryRead } } });
}

/** Shared Prisma client, reused across hot reloads in development. */
export const prisma = store.__cevaPrisma ?? createClient();

if (process.env.NODE_ENV !== "production") store.__cevaPrisma = prisma;
