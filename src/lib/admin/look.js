/** How the admin area looks for one person, kept in cookies so the first paint is already right. */
export const MODE_COOKIE = "admin-look";
export const SLIM_COOKIE = "admin-slim";
export const ADMIN_MODES = { light: "Light", dark: "Dark", system: "Match this device" };
export const readMode = (value) => (Object.hasOwn(ADMIN_MODES, value ?? "") ? value : "system");

/** The colour each person picks for their own admin area. The shades are in globals.css. */
export const ACCENT_COOKIE = "admin-colour";
export const ACCENTS = { plum: ["Plum", "#94184f"], sunrise: ["Sunrise", "#a63a08"], lake: ["Lake", "#0a655d"], ocean: ["Ocean", "#1060b0"] };
export const readAccent = (value) => (Object.hasOwn(ACCENTS, value ?? "") ? value : "plum");
