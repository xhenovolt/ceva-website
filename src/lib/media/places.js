import "server-only";
import { UserError } from "../errors";
import { isShortMap, near, readPlace } from "../blocks/map";

/** Follows a short Google Maps address as far as the place in it. Only Google is ever asked. */
export async function openShortMap(address) {
  let at = address.trim();
  for (let step = 0; step < 4; step++) {
    const found = readPlace(at);
    if (found) return found;
    const url = URL.canParse(at) && new URL(at);
    if (!url || url.protocol !== "https:" || !(isShortMap(at) || /(^|\.)google\.com$/.test(url.hostname))) break;
    const answer = await fetch(at, { redirect: "manual", signal: AbortSignal.timeout(8000) }).catch(() => null);
    const next = answer?.headers.get("location");
    if (!next) break;
    at = new URL(next, at).href;
  }
  throw new UserError("No place was found behind this address. Open it in Google Maps, and copy the long address from the top of the browser. Or move the pin yourself.");
}

/** Looks for a town, road or building by name, with OpenStreetMap's free search. Nothing about the person who searches is sent. */
export async function searchPlaces(words) {
  const query = new URLSearchParams({ q: words, format: "jsonv2", limit: "6", "accept-language": "en" });
  const answer = await fetch(`https://nominatim.openstreetmap.org/search?${query}`, { headers: { "User-Agent": "website-place-picker/1.0" }, signal: AbortSignal.timeout(9000) }).catch(() => null);
  const list = answer?.ok && await answer.json().catch(() => null);
  if (!Array.isArray(list)) throw new UserError("The search did not answer. Try again, or move the pin yourself.");
  return list.map((p) => ({ name: String(p.display_name).slice(0, 200), lat: near(Number(p.lat)), lng: near(Number(p.lon)), zoom: ["city", "town", "district", "county", "state"].includes(p.addresstype) ? 13 : 17 }));
}
