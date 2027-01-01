/** How a picture or video sits in the space it gets, such as a slide. Runs in the browser and on the server. */

export const FITS = { auto: "Choose for me", fill: "Fill the space", whole: "Show all of it" };
export const MAX_ZOOM = 3;
/** `x` and `y` say which part shows, from 0 to 1. Empty means the most important spot set in the photo library. */
export const USUAL_FRAME = { fit: "auto", zoom: 1, x: null, y: null };

/** Filling a space would cut away more than half of a picture this different from it. */
const TOO_DIFFERENT = 0.5;

const shapeOf = (media, usual) => (media?.width && media?.height ? media.width / media.height : usual);

/** The part that shows, from 0 to 1. In upright photos heads are near the top, so that part stays when nobody chose. */
export function spotOf(frame, media, shape) {
  const chosen = media?.focalY ?? 0.5;
  return { x: frame?.x ?? media?.focalX ?? 0.5, y: frame?.y ?? (chosen === 0.5 && shapeOf(media, shape) < Math.min(1, shape) ? 0.25 : chosen) };
}

/**
 * @param {{ fit: string, zoom: number, x: number | null, y: number | null }} frame what staff chose
 * @param {{ width?: number, height?: number, focalX?: number, focalY?: number } | null} media
 * @param {number} shape width divided by height of the space
 */
export function framing(frame, media, shape) {
  const { fit, zoom } = { ...USUAL_FRAME, ...frame };
  const own = shapeOf(media, shape);
  const { x, y } = spotOf(frame, media, shape);
  const part = Math.min(own, shape) / Math.max(own, shape);
  return { fit: fit === "auto" ? (part < TOO_DIFFERENT ? "whole" : "fill") : fit, style: { "--spot": `${Math.round(x * 100)}% ${Math.round(y * 100)}%`, "--zoom": zoom } };
}
