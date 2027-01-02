import "server-only";
import { audit } from "./audit";
import { parsePage } from "./blocks/data";
import { UserError } from "./errors";
import { keepBeforeEditing } from "./versions";
import { prisma } from "./prisma";

const inside = (content) => content.flatMap((block) => [block, ...Object.values(block.props).filter((v) => Array.isArray(v) && v[0]?.props).flatMap(inside)]);
const mapsIn = (data) => (data ? inside(parsePage(data).content).filter((block) => block.type === "Map") : []);

/** Every map on every page, with the place visitors see now. */
export async function listMaps() {
  const pages = await prisma.page.findMany({ where: { deletedAt: null }, orderBy: { path: "asc" }, select: { id: true, title: true, path: true, draft: true, published: true } });
  return pages.flatMap((page) => {
    const live = new Map(mapsIn(page.published?.data).map((block) => [block.props.id, block.props.spot]));
    return mapsIn(page.draft).map(({ props }) => ({ pageId: page.id, title: page.title, path: page.path, blockId: props.id, heading: props.heading, spot: props.spot, live: live.has(props.id) }));
  });
}

/** Puts a new place in one map: in the draft, and on the live page if the map is there. Nothing else on the page changes. */
export async function moveMap({ pageId, blockId, spot }, staffId) {
  return prisma.$transaction(async (tx) => {
    const page = await tx.page.findFirst({ where: { id: pageId, deletedAt: null } });
    if (!page) throw new UserError("That page no longer exists.");
    const put = (data) => {
      const next = parsePage(data);
      const map = inside(next.content).find((block) => block.type === "Map" && block.props.id === blockId);
      if (map) map.props.spot = spot;
      return map ? next : null;
    };
    const draft = put(page.draft);
    if (!draft) throw new UserError("That map is no longer on the page. Reload to see the maps there are.");
    const live = page.published && put(page.published.data);
    await keepBeforeEditing(tx, { entityType: "page", entityId: pageId, data: page.published ?? { title: page.title, seo: page.seo, data: page.draft }, staffId });
    const { count } = await tx.page.updateMany({ where: { id: pageId, updatedAt: page.updatedAt }, data: { draft, updatedAt: new Date(), ...(live && { published: { ...page.published, data: live } }) } });
    if (!count) throw new UserError("Someone changed this page just now. Please save again.");
    await audit({ staffId, action: "update", entityType: "page", entityId: pageId, summary: `Moved the map on ${page.title}` }, tx);
    return Boolean(live);
  });
}
