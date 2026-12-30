import "server-only";
import { prisma } from "./prisma";

/**
 * Records who changed what. Never pass passwords, codes or full payment details.
 * @param {{ staffId: string, action: string, entityType: string, entityId?: string, summary: string, detail?: object }} entry
 * @param {{ auditLog: { create: Function } }} [db] pass a transaction client to log atomically
 */
export function audit(entry, db = prisma) {
  return db.auditLog.create({ data: entry });
}
