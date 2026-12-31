/**
 * Every address of the old website, and where it leads now: the first live page
 * in its list. A page that is still a draft is skipped until it goes live.
 */
const OLD = {
  "/index.html": ["/"],
  "/about_us.html": ["/about"],
  "/aboutus.html": ["/about"],
  "/success.html": ["/success"],
  "/youtube.html": ["/videos", "/success"],
  "/gallery.html": ["/gallery", "/what-we-do"],
  "/contact_us.html": ["/contact"],
  "/donate.html": ["/donate", "/get-started"],
  "/ceva_profile_upload.pdf": ["/about"],
};
// These stand in for something that is not here yet, so nobody should remember them for good.
const FOR_NOW = ["/ceva_profile_upload.pdf"];

export const OLD_ADDRESSES = Object.keys(OLD);

/** Finds the new address. `find` answers what is at an address: a page, a redirect, or nothing. */
export async function leadOldAddress(path, find) {
  const old = path.toLowerCase();
  if (!Object.hasOwn(OLD, old)) return null;
  for (const [place, to] of OLD[old].entries()) {
    const found = await find(to);
    // Only the intended page is a lasting move. Browsers and Google remember those.
    if (found) return { redirect: found.redirect ?? to, permanent: place === 0 && !FOR_NOW.includes(old) && found.permanent !== false };
  }
  return { redirect: "/", permanent: false };
}
