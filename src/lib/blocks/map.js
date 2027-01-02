/** Places on a map. Runs in the browser and on the server. */

export const MIN_ZOOM = 2, MAX_MAP_ZOOM = 20;
/** Where the map opens when nothing is chosen yet: Iganga town. */
export const START = { lat: 0.6092, lng: 33.4686, zoom: 13 };

const fits = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 85 && Math.abs(lng) <= 180;
/** About one metre, which is as exact as a pin needs to be. */
export const near = (n) => Math.round(n * 100_000) / 100_000;

/** What Google Maps is asked for: the pin, or the name when a whole town should show. */
const asked = ({ lat, lng, name, pin }) => (pin || !name ? `${lat},${lng}` : name);
export const mapEmbed = (spot) => `https://www.google.com/maps?${new URLSearchParams({ q: asked(spot), z: spot.zoom, hl: "en", output: "embed" })}`;
export const mapLink = (spot) => `https://www.google.com/maps/search/?${new URLSearchParams({ api: 1, query: asked(spot) })}`;
/** The street as Google photographed it, and the same in a tab of its own. Many streets in Uganda have no such pictures. */
export const streetEmbed = ({ lat, lng }) => `https://www.google.com/maps?${new URLSearchParams({ layer: "c", cbll: `${lat},${lng}`, cbp: "11,0,0,0,0", hl: "en", output: "svembed" })}`;
export const streetLink = ({ lat, lng }) => `https://www.google.com/maps/@?${new URLSearchParams({ api: 1, map_action: "pano", viewpoint: `${lat},${lng}` })}`;

/** Short addresses from the Share button in Google Maps. The server has to ask where they lead. */
export const isShortMap = (value) => /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\/[\w-]+/.test(String(value).trim());

/**
 * Reads a place from what someone pasted: two numbers, or an address from Google Maps.
 * @returns {{ lat: number, lng: number, zoom?: number } | null}
 */
export function readPlace(value) {
  const words = decodeURIComponent(String(value ?? "").trim().replace(/%(?![\da-f]{2})/gi, "%25")).slice(0, 2000);
  const plain = words.match(/^\(?\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*\)?$/);
  const isMap = /^https:\/\/(www\.|maps\.)?google\.[a-z.]{2,6}\/(maps|\?|$)/.test(words) || /^https:\/\/maps\.google\./.test(words);
  // The pin itself (!3d…!4d…) is better than the middle of the screen (@…).
  const found = plain ?? (isMap && (words.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? words.match(/[?&](?:q|query|ll|destination)=(?:loc:)?(-?\d+\.\d+),\s*(-?\d+\.\d+)/) ?? words.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)));
  if (!found) return null;
  const [lat, lng] = [near(Number(found[1])), near(Number(found[2]))];
  const zoom = Number(words.match(/@-?[\d.]+,-?[\d.]+,(\d+(?:\.\d+)?)z/)?.[1]);
  return fits(lat, lng) ? { lat, lng, ...(zoom && { zoom: Math.min(MAX_MAP_ZOOM, Math.max(MIN_ZOOM, Math.round(zoom))) }) } : null;
}
