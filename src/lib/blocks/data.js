import "server-only";
import sanitizeHtml from "sanitize-html";
import { z } from "zod";
import { BLOCKS } from "@/components/blocks";
import { isPublic, whyPrivate } from "../media/rules";
import { safeHref, videoEmbed } from "./fields";

export const SCHEMA_VERSION = 1;
const MAX_BLOCKS = 300;

/** Upgrades by version: UPGRADES[1] turns version 1 data into version 2. */
const UPGRADES = {};

export const emptyPage = () => ({ schemaVersion: SCHEMA_VERSION, root: { props: {} }, content: [] });

export function cleanHtml(html) {
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "a", "h3", "h4", "blockquote"],
    allowedAttributes: { a: ["href"] },
    transformTags: {
      a: (_tag, attribs) => {
        const href = safeHref(attribs.href);
        return { tagName: "a", attribs: href ? { href } : {} };
      },
    },
  });
}

const mediaRef = z.object({
  id: z.string().min(1).max(60), alt: z.string().max(300).catch(""), filename: z.string().max(200).catch(""),
  width: z.number().int().positive().nullable().catch(null), height: z.number().int().positive().nullable().catch(null),
}).nullable().catch(null);

const namedRef = z.object({ id: z.string().min(1).max(60), name: z.string().max(120).catch("") }).nullable().catch(null);

function fieldSchema(f) {
  switch (f.kind) {
    case "text": case "longText": case "link":
      return z.string().max(f.max, `${f.label} is too long. The limit is ${f.max} characters.`).default(f.initial);
    case "richText":
      return z.string().max(f.max, `${f.label} is too long.`).default("").transform(cleanHtml);
    case "image": case "file": return mediaRef.default(null);
    case "shared": case "form": return namedRef.default(null);
    case "choice": return z.enum(Object.keys(f.options)).catch(f.initial);
    case "toggle": return z.boolean().catch(f.initial);
    case "list": return z.array(objectSchema(f.fields)).max(f.max, `${f.label}: the limit is ${f.max}.`).default([]);
    case "group": return objectSchema(f.fields).prefault({});
    // A slot cannot hold a block that has slots of its own, which keeps pages one level deep.
    case "slot": return z.array(z.lazy(() => blockSchema("slot"))).max(20).default([]);
    default: throw new Error(`Unknown field kind: ${f.kind}`);
  }
}

const objectSchema = (fields) =>
  z.object(Object.fromEntries(Object.entries(fields).map(([name, f]) => [name, fieldSchema(f)])));

const hasSlots = (block) => Object.values(block.fields).some((f) => f.kind === "slot");
/** Which blocks each place accepts. A shared section cannot hold another one, so they can never go round in circles. */
const ACCEPTS = {
  page: () => true,
  section: (block) => !block.topLevel,
  slot: (block) => !block.topLevel && !hasSlots(block),
};
const schemas = {};
function blockSchema(place) {
  return (schemas[place] ??= z.discriminatedUnion("type",
    Object.entries(BLOCKS).filter(([, b]) => ACCEPTS[place](b)).map(([type, b]) => z.object({
      type: z.literal(type),
      props: objectSchema(b.fields).extend({ id: z.string().regex(/^[\w-]{1,80}$/) }),
    }))));
}

const contentSchema = (place) => z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  content: z.lazy(() => z.array(blockSchema(place)).max(MAX_BLOCKS, "This page has too many sections.")),
});
const pageSchema = contentSchema("page");
const sectionSchema = contentSchema("section");

function parse(schema, input) {
  let data = { ...input, schemaVersion: input?.schemaVersion ?? SCHEMA_VERSION };
  while (UPGRADES[data.schemaVersion]) data = UPGRADES[data.schemaVersion](data);
  return { ...schema.parse(data), root: { props: {} } };
}

/** Brings stored or submitted page data up to date, checks it and cleans it. Throws a ZodError. */
export const parsePage = (input) => parse(pageSchema, input);
/** The same, for a shared section. */
export const parseSection = (input) => parse(sectionSchema, input);

/** Calls `visit(value, field, block)` for every setting on a page, including nested ones. */
export function walkFields(content, visit, { skipHidden = false } = {}) {
  const each = (values, fields, block) => {
    for (const [name, f] of Object.entries(fields)) {
      const value = values[name];
      visit(value, f, block);
      if (f.kind === "group") each(value, f.fields, block);
      if (f.kind === "list") value.forEach((item) => each(item, f.fields, block));
      if (f.kind === "slot") walkFields(value, visit, { skipHidden });
    }
  };
  for (const item of content) {
    if (skipHidden && item.props.look.hidden) continue;
    each(item.props, BLOCKS[item.type].fields, BLOCKS[item.type]);
  }
}

export function mediaIds(content) {
  const ids = new Set();
  walkFields(content, (value, f) => { if ((f.kind === "image" || f.kind === "file") && value) ids.add(value.id); });
  return [...ids];
}

function refIds(content, kind) {
  const ids = new Set();
  walkFields(content, (value, f) => { if (f.kind === kind && value) ids.add(value.id); });
  return [...ids];
}
/** Shared sections a page shows. */
export const sharedIds = (content) => refIds(content, "shared");
/** Forms a page shows, not counting those inside shared sections. */
export const formIds = (content) => refIds(content, "form");

/**
 * What must be fixed before a page can go live, in plain words.
 * @param {Map<string, object>} media the page's files, straight from the database
 * @param {Map<string, object>} [sections] the shared sections it shows, also from the database
 * @param {Map<string, object>} [forms] the forms it shows, also from the database
 */
export function publishProblems(data, media, sections = new Map(), forms = new Map()) {
  const problems = new Set();
  if (!data.content.some((b) => !b.props.look.hidden)) problems.add("Add at least one section.");
  walkFields(data.content, (value, f, block) => {
    const say = (message) => problems.add(`${block.label}: ${message}`);
    if (f.required && (value === null || value.length === 0 || (f.kind === "richText" && !value.replace(/<[^>]*>/g, "").trim()))) {
      say(`${f.label} is empty.`);
    }
    if (f.kind === "link" && value) {
      if (f.video ? !videoEmbed(value) : !safeHref(value)) {
        say(f.video ? "use a YouTube or Vimeo address." : `“${value.slice(0, 60)}” is not a working link. Start it with https:// or /`);
      }
    }
    if (f.kind === "shared" && value) {
      const found = sections.get(value.id);
      if (!found?.published) say(found ? `“${found.name}” has not been published yet.` : `“${value.name}” no longer exists.`);
    }
    if (f.kind === "form" && value) {
      const found = forms.get(value.id);
      if (!found?.active) say(found ? `the form “${found.name}” is not open. Publish it under Forms first.` : `the form “${value.name}” no longer exists.`);
    }
    if ((f.kind === "image" || f.kind === "file") && value) {
      const found = media.get(value.id);
      if (!isPublic(found)) say(found ? `“${found.filename}” is still private. ${whyPrivate(found)}` : "a chosen file is no longer in the library.");
    }
  }, { skipHidden: true });
  return [...problems];
}
