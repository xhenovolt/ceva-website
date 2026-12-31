import "server-only";
import { readEntryPath } from "./collections";
import { getLiveEntry } from "./entries";
import { getLivePage } from "./pages";

/** What visitors find at an address: a page, an entry, a redirect, or null. */
export async function findLive(path) {
  // Anything that could not be a page or an old address never reaches the database.
  if (!/^\/[\w./-]{0,200}$/.test(path)) return null;
  const address = readEntryPath(path);
  // An entry that moved is found among the redirects, like a page.
  return (address && (await getLiveEntry(address.type, address.slug))) ?? getLivePage(path);
}
