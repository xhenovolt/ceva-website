/** Rules for campaigns that both the website and the admin area need. No server code here. */

export const CURRENCIES = { UGX: "Uganda shillings (UGX)", USD: "US dollars (USD)", EUR: "Euros (EUR)", GBP: "British pounds (GBP)" };
export const PLACES = { both: "A pop-up when someone opens the website, and the bar at the top", popup: "Only the pop-up", bar: "Only the bar at the top" };
export const AGAIN = { visit: "At every visit, once", day: "At most once a day", week: "At most once a week", once: "Only once" };
export const MARK = "ceva-campaign";

export const money = (amount, currency) => `${currency} ${Number(amount).toLocaleString("en-US")}`;
/** How much of the target is there, from 0 to 100. Null when either amount is unknown. */
export const reached = ({ target, raised }) => (target && raised !== null && raised !== undefined ? Math.min(100, Math.floor((raised / target) * 100)) : null);

/** A campaign that changed is shown again. What was raised is left out, as it changes often. */
export function markOf({ text, details, link, target, currency }) {
  let n = 5381;
  for (const c of JSON.stringify([text, details, link, target, currency])) n = ((n * 33) ^ c.codePointAt(0)) >>> 0;
  return n.toString(36);
}

const parse = (value) => { try { return JSON.parse(value) ?? {}; } catch { return {}; } };
const DAY = 86_400_000;
/** Whether the window may open now. `kept` is what this browser remembers, `visit` what this visit remembers. */
export function mayShow({ mark, again, kept, visit }, now = Date.now()) {
  if (parse(visit).mark === mark) return false;
  const { mark: last, at } = parse(kept);
  if (last === "off") return false;
  if (last !== mark || again === "visit") return true;
  return again !== "once" && now - at >= (again === "week" ? 7 : 1) * DAY;
}

/** Whether the page someone is on is the one the campaign leads to. */
export const leadsHere = (link, path) => Boolean(link) && link.split(/[?#]/)[0].replace(/(.)\/$/, "$1") === path;
