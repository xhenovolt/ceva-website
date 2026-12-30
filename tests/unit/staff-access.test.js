import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.fn();
const findUnique = vi.fn();
const createUser = vi.fn();
const setRole = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
vi.mock("@/lib/auth/server", () => ({
  getAuth: () => ({ getSession: session, admin: { createUser, setRole, revokeUserSessions: vi.fn() } }),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { staff: { findUnique }, $queryRaw: vi.fn(), $transaction: vi.fn() } }));

const { requireStaff } = await import("@/lib/auth/staff");
const { inviteStaff, saveSettings, updateStaff } = await import("@/app/admin/actions");
const { prisma } = await import("@/lib/prisma");

const form = (o) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const signInAs = (role, extra = {}) => {
  session.mockResolvedValue({ data: { user: { id: "auth-1" } } });
  findUnique.mockResolvedValue(role ? { id: "me", role, disabled: false, ...extra } : null);
};

beforeEach(() => vi.clearAllMocks());

describe("server-side access", () => {
  it("refuses visitors, logins without a staff record, and disabled staff", async () => {
    session.mockResolvedValue({ data: null });
    await expect(requireStaff()).rejects.toMatchObject({ status: 401 });
    signInAs(null);
    await expect(requireStaff()).rejects.toMatchObject({ status: 401 });
    signInAs("SUPER_ADMIN", { disabled: true });
    await expect(requireStaff()).rejects.toMatchObject({ status: 401 });
  });

  it.each(["VIEWER", "AUTHOR", "EDITOR", "ADMIN"])("refuses %s the Super Admin actions", async (role) => {
    signInAs(role);
    const invited = await inviteStaff(null, form({ name: "New Person", email: "new@example.com", role: "SUPER_ADMIN" }));
    const updated = await updateStaff(null, form({ id: "other", role: "SUPER_ADMIN", disabled: "false" }));
    for (const result of [invited, updated]) expect(result).toEqual({ ok: false, message: "Your role does not allow this." });
    expect(createUser).not.toHaveBeenCalled();
    expect(setRole).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses an Editor the site settings", async () => {
    signInAs("EDITOR");
    expect((await saveSettings(null, form({ phone: "+256 700 000000" }))).ok).toBe(false);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses to reuse an unverified login when inviting", async () => {
    session.mockResolvedValue({ data: { user: { id: "auth-1" } } });
    findUnique.mockImplementation(async ({ where }) => (where.authUserId ? { id: "me", role: "SUPER_ADMIN", disabled: false } : null));
    prisma.$queryRaw.mockResolvedValue([{ id: "x", verified: false }]);
    const result = await inviteStaff(null, form({ name: "New Person", email: "new@example.com", role: "VIEWER" }));
    expect(result.ok).toBe(false);
    expect(setRole).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("stops a Super Admin from changing their own access", async () => {
    signInAs("SUPER_ADMIN");
    const result = await updateStaff(null, form({ id: "me", role: "VIEWER", disabled: "false" }));
    expect(result.message).toMatch(/your own/);
    expect(setRole).not.toHaveBeenCalled();
  });

  it("rejects bad input before saving", async () => {
    signInAs("ADMIN");
    const result = await saveSettings(null, form({ facebook: "javascript:alert(1)" }));
    expect(result.ok).toBe(false);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
