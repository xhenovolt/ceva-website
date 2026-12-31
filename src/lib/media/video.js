import "server-only";
import { UserError } from "../errors";

const HEVC = /hvc1|hev1|dvh1|dvhe/;
const OPEN = /avc1|avc3|av01|vp09|vp08/;
/** Parts that hold notes about a film, such as where it was made. None is needed to play it. */
const NOTES = new Set(["udta", "meta", "uuid"]);

/** The parts between two places of an MP4 file. Throws when their sizes make no sense. */
function* boxes(file, from, to) {
  for (let at = from; at + 8 <= to;) {
    let size = file.readUInt32BE(at), head = 8;
    if (size === 1 && at + 16 <= to) { size = Number(file.readBigUInt64BE(at + 8)); head = 16; }
    if (size === 0) size = to - at;
    if (size < head || at + size > to) throw new RangeError("Bad size");
    yield { type: file.toString("latin1", at + 4, at + 8), at, start: at + head, end: at + size };
    at += size;
  }
}

/** Turns a part into empty space of the same length, so nothing else in the file moves. */
function blank(file, { at, start, end }) {
  file.write("free", at + 4, "latin1");
  file.fill(0, start, end);
}

/** A track of notes recorded along with the film, which phones and action cameras use for position. */
function isNotesTrack(file, track) {
  const media = [...boxes(file, track.start, track.end)].find((b) => b.type === "mdia");
  const handler = media && [...boxes(file, media.start, media.end)].find((b) => b.type === "hdlr");
  return handler ? file.toString("latin1", handler.start + 8, handler.start + 12) === "meta" : false;
}

/**
 * Checks what a video really is and removes its notes, such as GPS position.
 * The film itself is kept as it is. Changes `input`.
 * @param {Buffer} input
 */
export function processVideo(input) {
  if (input.readUInt32BE(0) === 0x1a45dfa3 && input.subarray(0, 100).includes("webm")) return { body: input, mimeType: "video/webm", extension: "webm" };
  if (input.toString("latin1", 4, 8) !== "ftyp") throw new UserError("This file type is not allowed. Use an MP4, MOV or WebM video.");
  try {
    let codecs = "";
    for (const part of boxes(input, 0, input.length)) {
      if (NOTES.has(part.type)) blank(input, part);
      if (part.type !== "moov") continue;
      codecs = input.toString("latin1", part.start, part.end);
      for (const inner of boxes(input, part.start, part.end)) {
        if (NOTES.has(inner.type) || (inner.type === "trak" && isNotesTrack(input, inner))) blank(input, inner);
        else if (inner.type === "trak") for (const deep of boxes(input, inner.start, inner.end)) if (NOTES.has(deep.type)) blank(input, deep);
      }
    }
    if (!OPEN.test(codecs)) {
      throw new UserError(HEVC.test(codecs)
        ? "Many phones and computers cannot play this kind of video (HEVC). Save it as MP4 with H.264, or put it on YouTube and paste the address."
        : "Browsers cannot play this video. Save it as MP4 with H.264, or put it on YouTube and paste the address.");
    }
  } catch (error) {
    if (error instanceof UserError) throw error;
    throw new UserError("This video is damaged or was not fully saved.");
  }
  return { body: input, mimeType: "video/mp4", extension: "mp4" };
}
