import "server-only";
import { ALIGNS, FREE_START, MIN_FREE, MIN_WIDTH } from "@/lib/blocks/place";
import sanitizeHtml from "sanitize-html";
import { z } from "zod";
import { FITS, MAX_ZOOM, USUAL_FRAME } from "../media/frame";
import { BLOCKS } from "@/components/blocks";
import { isPublic, whyPrivate } from "../media/rules";
import { videoSource } from "../media/address";
import { safeHref } from "./fields";
import { MAX_MAP_ZOOM, MIN_ZOOM, START } from "./map";

export const SCHEMA_VERSION = 1;
const MAX_BLOCKS = 300;

/** Upgrades by version: UPGRADES[1] turns version 1 data into version 2. */
const UPGRADES = {};

export const emptyPage = () => ({ schemaVersion: SCHEMA_VERSION, root: { props: {} }, content: [] });

function aligned(tagName, { style }) {
  const side = String(style ?? "").match(/(?:^|;)\s*text-align:\s*(left|center|right|justify)\s*(?:;|$)/)?.[1];
  return { tagName, attribs: side ? { style: `text-align:${side}` } : {} };
}

export function cleanHtml(html) {
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "a", "h3", "h4", "blockquote", "u", "s", "hr"],
    allowedAttributes: { a: ["href"], p: ["style"], h3: ["style"], h4: ["style"] },
    // The one style there is gets written anew below, so nothing else can come through.
    parseStyleAttributes: false,
    transformTags: {
      p: aligned, h3: aligned, h4: aligned,
      a: (_tag, attribs) => {
        const href = safeHref(attribs.href);
        return { tagName: "a", attribs: href ? { href } : {} };
      },
    },
  });
}

/** Fields that point to something in the media library. */
const FILES = new Set(["image", "file", "video"]);

const mediaRef = z.object({
  id: z.string().min(1).max(60), alt: z.string().max(300).catch(""), filename: z.string().max(200).catch(""),
  width: z.number().int().positive().nullable().catch(null), height: z.number().int().positive().nullable().catch(null),
}).nullable().catch(null);

const spot = z.number().min(0).max(1).nullable().catch(null).default(null);
const frameRef = z.object({ fit: z.enum(Object.keys(FITS)).catch("auto"), zoom: z.number().min(1).max(MAX_ZOOM).catch(1), x: spot, y: spot }).catch(USUAL_FRAME).default(USUAL_FRAME);

const namedRef = z.object({ id: z.string().min(1).max(60), name: z.string().max(120).catch("") }).nullable().catch(null);

const DAY = /^\d{4}-\d\d-\d\d$/;
const DAY_TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;

/** JavaScript reads 31 February as 3 March, so the date must also come back unchanged. */
function isReal(value, time) {
  if (!(time ? DAY_TIME : DAY).test(value)) return false;
  const date = new Date(`${value}${time ? ":00" : "T00:00:00"}Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const mapRef = z.object({
  lat: z.number().min(-85).max(85), lng: z.number().min(-180).max(180), zoom: z.number().min(MIN_ZOOM).max(MAX_MAP_ZOOM).catch(START.zoom),
  name: z.string().trim().max(120).catch(""), pin: z.boolean().catch(true),
}).nullable().catch(null).default(null);

const hundredths = z.number().min(0).max(100);
const phoneRef = z.object({ x: hundredths, y: hundredths, width: hundredths.min(MIN_WIDTH) });
const placeRef = phoneRef.extend({ align: z.enum(Object.keys(ALIGNS)).catch("left"), phone: phoneRef.nullable().catch(null).default(null) }).nullable().catch(null).default(null);

const freeSpot = z.object({ x: hundredths, y: hundredths, width: hundredths.min(MIN_FREE) });
const freeRef = freeSpot.extend({ phone: freeSpot.nullable().catch(null).default(null) }).catch(FREE_START).default(FREE_START);

/** The shade used to have three names. */
const OLD_SHADES = { light: 60, normal: 72, strong: 86 };

function fieldSchema(f) {
  switch (f.kind) {
    case "text": case "longText": case "link":
      return z.string().max(f.max, `${f.label} is too long. The limit is ${f.max} characters.`).default(f.initial);
    case "richText":
      return z.string().max(f.max, `${f.label} is too long.`).default("").transform(cleanHtml);
    case "image": case "file": case "video": return mediaRef.default(null);
    case "frame": return frameRef;
    case "place": return placeRef;
    case "free": return freeRef;
    case "percent": return z.preprocess((v) => OLD_SHADES[v] ?? v, z.number().min(0).max(100)).catch(f.initial).default(f.initial);
    case "map": return mapRef;
    case "colour": return z.string().regex(/^(#[0-9a-f]{6})?$/i).catch("").default("");
    case "shared": case "form": return namedRef.default(null);
    case "choice": return z.enum(Object.keys(f.options)).catch(f.initial);
    case "when": return z.string().refine((v) => !v || isReal(v, f.time), `${f.label}: choose a real date${f.time ? " and time" : ""}.`).default("");
    case "toggle": return z.boolean().catch(f.initial);
    case "list": return z.array(objectSchema(f.fields)).max(f.max, `${f.label}: the limit is ${f.max}.`).default([]);
    case "group": return objectSchema(f.fields).prefault({});
    // A slot cannot hold a block that has slots of its own, which keeps pages one level deep.
    case "slot": return z.array(z.lazy(() => blockSchema("slot"))).max(20).default([]);
    default: throw new Error(`Unknown field kind: ${f.kind}`);
  }
}

export const objectSchema = (fields) =>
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

/** Calls `visit(value, field, block, siblings)` for every setting on a page, including nested ones. */
export function walkFields(content, visit, { skipHidden = false } = {}) {
  for (const item of content) {
    if (skipHidden && item.props.look.hidden) continue;
    const block = BLOCKS[item.type];
    walkValues(item.props, block.fields, (value, f, siblings) => visit(value, f, block, siblings), (inner) => walkFields(inner, visit, { skipHidden }));
  }
}

function walkValues(values, fields, visit, enterSlot) {
  for (const [name, f] of Object.entries(fields)) {
    const value = values[name];
    visit(value, f, values);
    if (f.kind === "group") walkValues(value, f.fields, visit, enterSlot);
    if (f.kind === "list") value.forEach((item) => walkValues(item, f.fields, visit, enterSlot));
    if (f.kind === "slot") enterSlot(value);
  }
}

export function mediaIds(content) {
  const ids = new Set();
  walkFields(content, (value, f) => { if (FILES.has(f.kind) && value) ids.add(value.id); });
  return [...ids];
}

function refIds(content, kind) {
  const ids = new Set();
  walkFields(content, (value, f) => { if (f.kind === kind && value) ids.add(value.id); });
  return [...ids];
}
/** Pictures in the parts of a page that visitors see, in order. */
export function shownPictures(content) {
  const ids = new Set();
  walkFields(content, (value, f) => { if (f.kind === "image" && value) ids.add(value.id); }, { skipHidden: true });
  return [...ids];
}
/** Shared sections a page shows. */
export const sharedIds = (content) => refIds(content, "shared");
/** Forms a page shows, not counting those inside shared sections. */
export const formIds = (content) => refIds(content, "form");

/** Whether a page shows a kind of block, not counting those inside shared sections. */
export function hasBlock(content, type) {
  let found = false;
  walkFields(content, (_value, _f, block) => { found ||= block === BLOCKS[type]; });
  return found;
}

/** Kinds of entry that lists on a page show. */
export function entryTypes(content) {
  const types = new Set();
  walkFields(content, (value, f) => { if (f.entryType) types.add(value); });
  return [...types];
}

/** Whether visitors see a list of this kind of entry here. */
export function showsEntries(content, type) {
  let found = false;
  walkFields(content, (value, f) => { found ||= Boolean(f.entryType) && value === type; }, { skipHidden: true });
  return found;
}

/**
 * What must be fixed before a page can go live, in plain words.
 * @param {Map<string, object>} media the page's files, straight from the database
 * @param {Map<string, object>} [sections] the shared sections it shows, also from the database
 * @param {Map<string, object>} [forms] the forms it shows, also from the database
 */
export function publishProblems(data, media, sections = new Map(), forms = new Map()) {
  const problems = new Set();
  if (!data.content.some((b) => !b.props.look.hidden)) problems.add("Add at least one section.");
  walkFields(data.content, (value, f, block, siblings) => {
    checkValue(value, f, (message) => problems.add(`${block.label}: ${message}`), { media, sections, forms, siblings });
  }, { skipHidden: true });
  return [...problems];
}

/** The same, for the settings of one entry. */
export function valueProblems(values, fields, media) {
  const problems = new Set();
  walkValues(values, fields, (value, f, siblings) => checkValue(value, f, (message) => problems.add(message[0].toUpperCase() + message.slice(1)), { media, siblings }));
  return [...problems];
}

/** Marks a gap in a draft. Words with it can never go live. */
const GAP = /needs content from ceva/i;

function checkValue(value, f, say, { media, sections, forms, siblings }) {
  const instead = f.orVideo && (siblings.video || siblings.videoUrl);
  if (typeof value === "string" && GAP.test(value)) say(`${f.label} still says “Needs content from CEVA”. Fill in or remove that part.`);
  if (f.must && value !== f.must.value) say(f.must.message);
  if (f.required && !instead && !(f.orVisual && (siblings.picture || siblings.video || siblings.videoUrl)) && (value === null || value.length === 0 || (f.kind === "richText" && !value.replace(/<[^>]*>/g, "").trim()))) {
    say(f.orVideo ? "choose a picture or a video." : `${f.label} is empty.`);
  }
  if (f.kind === "link" && value) {
    if (f.video ? !videoSource(value) : !safeHref(value)) {
      say(f.video ? "this address does not lead to a video. Use one from YouTube, TikTok, Facebook or Vimeo, or an MP4 file." : `“${value.slice(0, 60)}” is not a working link. Start it with https:// or /`);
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
  if (FILES.has(f.kind) && value) {
    const found = media.get(value.id);
    if (!isPublic(found)) say(found ? `“${found.filename}” is still private. ${whyPrivate(found)}` : "a chosen file is no longer in the library.");
  }
}
