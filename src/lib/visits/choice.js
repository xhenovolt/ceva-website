/** What a visitor decided about the optional cookie. */
export const CHOICE_COOKIE = "ceva_cookies";
export const VISITOR_COOKIE = "ceva_visitor";
export const COOKIE_DAYS = 180;
export const NOTICE = "This website uses one optional cookie. It only tells us when someone comes back, so we can see how useful the website is. We do not use it for adverts.";

/** @returns {"yes" | "no" | null} */
export const readChoice = (cookies) => cookies?.match(/(?:^|;\s*)ceva_cookies=(yes|no)(?:;|$)/)?.[1] ?? null;
