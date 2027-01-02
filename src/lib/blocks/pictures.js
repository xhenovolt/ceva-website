import { BLOCKS } from "@/components/blocks";
import { initialValues } from "./fields";

const WIDE = { bottom: 1, center: 1, top: 1, under: 1, none: 1 };
const NAMES = ["heading", "title", "name", "caption"];
const nameOf = (values) => NAMES.map((key) => values[key]).find((v) => typeof v === "string" && v.trim())?.trim() ?? "";
/** The setting inside a list that holds a picture, such as the picture of each card. */
const pictureIn = (f) => Object.keys(f.fields).find((name) => f.fields[name].kind === "image");

/** How the picture or video in a place is fitted, and the shape of that place. */
const frameBeside = (fields, values, at) => (fields.frame ? { frame: { path: [...at, "frame"], value: values.frame, ratio: values.shape ?? (values.words in WIDE ? "16x9" : "4x3") } } : {});

/** The words that go with one photo or video of a gallery. */
const WORDS = ["caption", "about", "group"];
const wordsBeside = (fields, values, at) => (fields.group ? { words: { path: at, value: Object.fromEntries(WORDS.map((key) => [key, values[key]])), limits: Object.fromEntries(WORDS.map((key) => [key, fields[key].max])) } } : {});

/** The library video that is shown instead of a picture, or can be. */
const filmBeside = (fields, values, at) => (fields.video?.kind === "video" ? { film: { path: [...at, "video"], value: values.video, address: fields.videoUrl && { path: [...at, "videoUrl"], value: values.videoUrl } } } : {});

/**
 * The sections of a page in order, each with every place that holds or can hold a picture.
 * `path` leads to the place inside `content`. `more` is set where any number of pictures can be added.
 */
export function picturePlaces(content, base = []) {
  return content.flatMap(({ type, props }, i) => {
    const { label, fields } = BLOCKS[type];
    const at = [...base, i, "props"];
    const section = { id: props.id, type, label, index: base.length ? null : i, heading: nameOf(props), hidden: props.look.hidden, block: BLOCKS[type].topLevel ? null : { type, props }, path: at, spots: [], more: null };
    const inside = [];
    for (const [name, f] of Object.entries(fields)) {
      if (f.kind === "image") section.spots.push({ path: [...at, name], label: f.label, value: props[name], keep: Boolean(f.required), ...filmBeside(fields, props, at), ...frameBeside(fields, props, at) });
      if (f.kind === "slot") inside.push(...picturePlaces(props[name], [...at, name]));
      const key = f.kind === "list" && pictureIn(f);
      if (!key) continue;
      const whole = Boolean(f.fields[key].required);
      section.heading ||= nameOf(props[name][0] ?? {});
      props[name].forEach((item, n) => section.spots.push({ path: [...at, name, n, key], label: nameOf(item) || `${whole ? "Picture" : f.label} ${n + 1}`, value: item[key], whole, ...filmBeside(f.fields, item, [...at, name, n]), ...frameBeside(f.fields, item, [...at, name, n]), ...wordsBeside(f.fields, item, [...at, name, n]) }));
      if (whole) section.more = { path: [...at, name], key, room: f.max - props[name].length };
    }
    props.look.placed?.forEach((item, n) => {
      const spot = [...at, "look", "placed", n], { fields: f } = fields.look.fields.placed;
      section.spots.push({ path: [...spot, "picture"], label: `Placed by hand, number ${n + 1}`, value: item.picture, ...filmBeside(f, item, spot), ...frameBeside(f, item, spot) });
    });
    return [section, ...inside];
  });
}

function change(node, [step, ...rest], update) {
  const next = Array.isArray(node) ? [...node] : { ...node };
  next[step] = rest.length ? change(node[step], rest, update) : update(node[step]);
  return next;
}

/** Changes how the picture or video in a place is fitted. */
export const setFrame = (content, { frame }, value) => change(content, frame.path, () => value);

/** Puts the address of a video in the place of a picture, or takes it out. */
export const setFilmAddress = (content, { film }, address) => change(content, film.address.path, () => address);

/** Puts a video in the place of a picture, or takes it out. A gallery entry with nothing left goes as a whole. */
export function setFilm(content, { path, whole, value, film }, video) {
  if (!video && whole && !value && !film.address?.value) return setPicture(content, { path, whole }, null);
  return change(content, film.path, () => video);
}

/** Puts a picture in a place, or takes it out. In a gallery the whole entry goes, so no empty frame is left. */
export function setPicture(content, { path, whole, film }, picture) {
  if (picture || !whole || film?.value || film?.address?.value) return change(content, path, () => picture);
  return change(content, path.slice(0, -2), (items) => items.filter((_, n) => n !== path.at(-2)));
}

/** Swaps a gallery picture with the one beside it. */
export function movePicture(content, { path }, by) {
  return change(content, path.slice(0, -2), (items) => {
    const from = path.at(-2);
    if (!items[from + by]) return items;
    const next = [...items];
    [next[from], next[from + by]] = [next[from + by], next[from]];
    return next;
  });
}

const entry = (type, name, key) => (picture) => ({ ...initialValues(BLOCKS[type].fields[name].fields), [key]: picture });

/** Adds pictures at the end of a gallery. */
export function addPictures(content, { path, key, room }, pictures) {
  return change(content, path, (items) => [...items, ...pictures.slice(0, room).map(entry("Gallery", "items", key))]);
}

/** Adds one video at the end of a gallery. */
export function addFilm(content, { path }, video) {
  return change(content, path, (items) => [...items, entry("Gallery", "items", "video")(video)]);
}

/** Adds a place at the end of a gallery for a video that is kept elsewhere. */
export const addAddress = (content, { path }) => change(content, path, (items) => [...items, initialValues(BLOCKS.Gallery.fields.items.fields)]);

/** Adds one video between two sections, as a section of its own. */
export function insertFilm(content, index, video, id) {
  return content.toSpliced(index, 0, { type: "PictureOnly", props: { ...structuredClone(BLOCKS.PictureOnly.initial), id, video, shape: "16x9" } });
}

/** Adds an empty space on which anything can be placed. */
export const insertFree = (content, index, id, part) => content.toSpliced(index, 0, { type: "Free", props: { ...structuredClone(BLOCKS.Free.initial), id, look: { ...structuredClone(BLOCKS.Free.initial.look), ...part } } });

/** Changes the words of one photo or video. */
export const setWords = (content, { words }, part) => change(content, words.path, (item) => ({ ...item, ...part }));

/** Changes the appearance of a section, such as what is placed on it or how wide it is. */
export const setPlaced = (content, { path }, part) => change(content, [...path, "look"], (look) => ({ ...look, ...part }));

/** Adds a new section of pictures so that it becomes number `index` on the page. */
export function insertPictures(content, index, pictures, id) {
  const props = { ...structuredClone(BLOCKS.Gallery.initial), id, layout: "grid", items: pictures.map(entry("Gallery", "items", "picture")) };
  return content.toSpliced(index, 0, { type: "Gallery", props });
}
