/** Lowest to highest. A role can do everything the roles before it can. */
export const ROLES = ["VIEWER", "AUTHOR", "EDITOR", "ADMIN", "SUPER_ADMIN"];

export const ROLE_LABELS = {
  VIEWER: "Viewer",
  AUTHOR: "Author",
  EDITOR: "Editor",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
};

/** The lowest role allowed to perform each action. */
const MINIMUM_ROLE = {
  "admin.view": "VIEWER",
  "content.draft": "AUTHOR",
  "media.upload": "AUTHOR",
  "content.publish": "EDITOR",
  "content.delete": "EDITOR",
  "media.manage": "EDITOR",
  "menu.manage": "EDITOR",
  "form.manage": "EDITOR",
  "inbox.manage": "EDITOR",
  "theme.manage": "ADMIN",
  "settings.manage": "ADMIN",
  "redirect.manage": "ADMIN",
  "user.manage": "ADMIN",
  "audit.view": "ADMIN",
  "personal-data.manage": "ADMIN",
  "user.manage-super": "SUPER_ADMIN",
  "donation.manage": "SUPER_ADMIN",
};

/**
 * Unknown roles and unknown actions are always refused.
 * @param {string | null | undefined} role
 * @param {string} action
 */
export function can(role, action) {
  const have = ROLES.indexOf(role ?? "");
  const need = ROLES.indexOf(MINIMUM_ROLE[action] ?? "");
  return have !== -1 && need !== -1 && have >= need;
}

/**
 * Whether `actor` may give `targetRole` to someone who currently has `currentRole`.
 * Only a Super Admin can create, change or remove another Super Admin.
 */
export function canAssignRole(actor, targetRole, currentRole = null) {
  if (!ROLES.includes(targetRole) || !can(actor, "user.manage")) return false;
  const touchesSuper = targetRole === "SUPER_ADMIN" || currentRole === "SUPER_ADMIN";
  return !touchesSuper || can(actor, "user.manage-super");
}
