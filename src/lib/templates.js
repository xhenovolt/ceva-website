import "server-only";
import { audit } from "./audit";
import { parsePage } from "./blocks/data";
import { UserError } from "./errors";
import { prisma } from "./prisma";

const block = (type, props = {}) => ({ type, props });
const join = block("CallToAction", {
  heading: "Work with CEVA", body: "Give, volunteer, or bring your organisation alongside ours.",
  buttonLabel: "Get involved", buttonLink: "/get-started", look: { background: "dusk" },
});

/**
 * Ready-made layouts. Settings are left empty on purpose: the editor shows what to
 * write, and an unfinished page cannot be published.
 */
export const BUILT_IN = {
  blank: { name: "Blank page", description: "Start with nothing and add your own sections.", blocks: [] },
  programme: {
    name: "Programme", description: "An area of work: the promise, what you do, results and a next step.",
    blocks: [block("Hero", { look: { background: "glow" } }), block("RichText"), block("ImageText"), block("Numbers", { look: { background: "brand" } }), block("Cards", { heading: "More of our work", look: { background: "shaded" } }), join],
  },
  story: {
    name: "Story", description: "One person or group, told in their own words, with pictures.",
    blocks: [block("Hero"), block("RichText", { look: { width: "narrow" } }), block("Quote", { look: { background: "shaded" } }), block("Gallery"), join],
  },
  appeal: {
    name: "Appeal", description: "Why help is needed, what a gift does, and common questions.",
    blocks: [block("Hero", { look: { background: "glow" } }), block("ImageText"), block("Numbers", { look: { background: "brand" } }), block("Questions", { heading: "Questions people ask" }), block("CallToAction", { tone: "donate", look: { background: "accent" } })],
  },
  people: {
    name: "People", description: "Introduce a team, a group or your partners.",
    blocks: [block("Hero"), block("RichText"), block("Cards", { look: { background: "shaded" } }), join],
  },
  entries: {
    name: "List of entries", description: "All your news, events, stories, projects or documents, always up to date.",
    blocks: [block("Hero"), block("Entries", { layout: "grid", limit: "48" }), join],
  },
  resources: {
    name: "Reports and downloads", description: "Files to download, with a short introduction.",
    blocks: [block("Hero"), block("Downloads"), block("Questions", { heading: "Questions people ask", look: { background: "shaded" } }), join],
  },
};

const build = (key) => parsePage({ content: BUILT_IN[key].blocks.map((b, i) => ({ type: b.type, props: { ...b.props, id: `${b.type}-${key}-${i}` } })) });

export const listTemplates = () => prisma.template.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, description: true } });

/** The layout to start a page from. `key` names a ready-made one, or is the id of a saved one. */
export async function getTemplateData(key) {
  if (Object.hasOwn(BUILT_IN, key)) return build(key);
  const saved = await prisma.template.findUnique({ where: { id: key } });
  if (!saved) throw new UserError("That template no longer exists. Choose another one.");
  return parsePage(saved.data);
}

export async function saveTemplate({ id, name, description }, staffId) {
  await prisma.$transaction(async (tx) => {
    const page = await tx.page.findFirst({ where: { id, deletedAt: null } });
    if (!page) throw new UserError("That page no longer exists.");
    const taken = Object.values(BUILT_IN).some((t) => t.name.toLowerCase() === name.toLowerCase())
      || (await tx.template.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }));
    if (taken) throw new UserError("There is already a template with that name.");
    const template = await tx.template.create({ data: { name, description, data: parsePage(page.draft) } });
    await audit({ staffId, action: "create", entityType: "template", entityId: template.id, summary: `Saved ${page.title} as the template ${name}` }, tx);
  });
}

export async function deleteTemplate({ id }, staffId) {
  await prisma.$transaction(async (tx) => {
    const template = await tx.template.findUnique({ where: { id } });
    if (!template) throw new UserError("That template no longer exists.");
    await tx.template.delete({ where: { id } });
    await audit({ staffId, action: "delete", entityType: "template", entityId: id, summary: `Deleted the template ${template.name}`, detail: { before: template.data } }, tx);
  });
}
