import { UserError } from "./errors";

/** Addresses the website itself needs, and files that are always answered first. */
const RESERVED = /^\/(admin|api|media|share|_next)(\/|$)|^\/(robots\.txt|humans\.txt|sitemap\.xml|favicon\.ico|icon\.png|emblem\.webp)$/;
const OURS = /^(?:https?:\/\/)?(?:www\.)?cevacdo\.org(?=[/?#]|$)/i;

/** Turns what staff type or paste into a path on this website, or null when it is an address elsewhere. */
function ownPath(typed) {
  let text = typed.trim();
  if (OURS.test(text)) text = text.replace(OURS, "") || "/";
  else if (/^[a-z][\w+.-]*:|^\/\//i.test(text)) return null;
  if (/[?#]/.test(text)) throw new UserError("Leave out the ? or # and everything after it. The website looks only at the part before.");
  return (text.startsWith("/") ? text : `/${text}`).replace(/(?<=.)\/+$/, "");
}

/** The old address, in small letters, because old links are typed both ways. */
export function readFrom(typed) {
  const path = ownPath(typed);
  if (path === null) throw new UserError("The old address must be on this website, such as /old-page.html.");
  if (path === "/") throw new UserError("The home page cannot lead somewhere else.");
  if (!/^\/[\w./-]{1,199}$/.test(path) || /\/[/.]/.test(path)) throw new UserError("The old address can only have letters, numbers, dashes, dots and slashes, such as /old-page.html.");
  if (RESERVED.test(path.toLowerCase())) throw new UserError("The website itself uses that address.");
  return path.toLowerCase();
}

/** The new address: a path here, or a secure address elsewhere. */
export function readTo(typed) {
  const path = ownPath(typed);
  if (path !== null) return path;
  const url = URL.canParse(typed.trim()) ? new URL(typed.trim()) : null;
  if (url?.protocol !== "https:" || url.username || url.password) throw new UserError("An address on another website must start with https://");
  return url.href;
}
