import "server-only";

const SNAPSHOT_EVERY = 10 * 60 * 1000;
const KEEP_AUTOSAVES = 30;
const LABEL = "Before editing";

export const keepVersion = (tx, { entityType, entityId, label, data, staffId }) =>
  tx.version.create({ data: { entityType, entityId, label, data, authorId: staffId } });

/** Keeps a copy from before this spell of editing, at most every ten minutes. Says whether it did. */
export async function keepBeforeEditing(tx, { entityType, entityId, data, staffId }) {
  const recent = await tx.version.findFirst({
    where: { entityType, entityId, createdAt: { gt: new Date(Date.now() - SNAPSHOT_EVERY) } }, select: { id: true },
  });
  if (recent) return false;
  await keepVersion(tx, { entityType, entityId, label: LABEL, data, staffId });
  const old = await tx.version.findMany({
    where: { entityType, entityId, label: LABEL }, orderBy: { createdAt: "desc" }, skip: KEEP_AUTOSAVES, select: { id: true },
  });
  if (old.length) await tx.version.deleteMany({ where: { id: { in: old.map((v) => v.id) } } });
  return true;
}
