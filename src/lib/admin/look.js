/** How the admin area looks for one person, kept in cookies so the first paint is already right. */
export const MODE_COOKIE = "admin-look";
export const SLIM_COOKIE = "admin-slim";
export const ADMIN_MODES = { light: "Light", dark: "Dark", system: "Match this device" };
export const readMode = (value) => (Object.hasOwn(ADMIN_MODES, value ?? "") ? value : "system");
