import { describe, expect, it } from "vitest";
import { can, canAssignRole } from "@/lib/permissions";

describe("permissions", () => {
  it("keeps payment details to Super Admins", () => {
    for (const role of ["VIEWER", "AUTHOR", "EDITOR", "ADMIN"]) {
      expect(can(role, "donation.manage")).toBe(false);
    }
    expect(can("SUPER_ADMIN", "donation.manage")).toBe(true);
  });
  it("lets authors draft but not publish", () => {
    expect(can("AUTHOR", "content.draft")).toBe(true);
    expect(can("AUTHOR", "content.publish")).toBe(false);
  });
  it("refuses unknown roles and actions", () => {
    expect(can(undefined, "admin.view")).toBe(false);
    expect(can("SUPER_ADMIN", "nope")).toBe(false);
  });
  it("stops an Admin from creating or demoting a Super Admin", () => {
    expect(canAssignRole("ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole("ADMIN", "VIEWER", "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole("ADMIN", "EDITOR", "VIEWER")).toBe(true);
  });
});
