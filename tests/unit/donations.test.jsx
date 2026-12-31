import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.fn();
const proxied = vi.fn();
const table = { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() };
const log = vi.fn();
const tries = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife() {}, cacheTag() {}, revalidatePath() {}, updateTag() {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie: "a=b", origin: "https://site.test", host: "site.test" }) }));
vi.mock("@/lib/auth/server", () => ({ getAuth: () => ({ getSession: session, handler: () => ({ GET: proxied, POST: proxied }) }) }));
vi.mock("@/lib/prisma", () => {
  const prisma = { staff: { findUnique: async () => staff }, donationMethod: table, auditLog: { create: log }, rateLimit: { deleteMany: vi.fn() }, $queryRaw: tries };
  prisma.$transaction = (run) => run(prisma);
  return { prisma };
});
let staff;
const { prisma } = await import("@/lib/prisma");
const actions = await import("@/app/admin/(panel)/donations/actions");
const { getCheckedMethods } = await import("@/lib/donations");
const { mask, methodSchema, paypalUrl } = await import("@/lib/donation-rules");
const { Blocks } = await import("@/components/blocks/render");
const { hasBlock, parsePage } = await import("@/lib/blocks/data");
const route = await import("@/app/api/auth/[...path]/route");

const base = new Date(0).toISOString();
const details = { bank: "Test Bank", branch: "", accountName: "Test Name", accountNumber: "0000 1111 2222", currency: "ugx", swift: "" };
const bank = { kind: "bank", label: "Bank transfer", details, password: "right" };
const one = { id: "m1", base, password: "right", checked: true };
const saved = { id: "m1", kind: "bank", label: "Bank transfer", details: { ...details, currency: "UGX" }, published: true };
const wrote = () => [table.create, table.updateMany, table.deleteMany].some((f) => f.mock.calls.length);

beforeEach(() => {
  vi.clearAllMocks();
  staff = { id: "me", role: "SUPER_ADMIN", disabled: false };
  session.mockResolvedValue({ data: { user: { id: "auth-1" } } });
  tries.mockResolvedValue([{ count: 1 }]);
  proxied.mockImplementation(async (request) => ((await request.json()).password === "right" ? Response.json({ status: true }) : Response.json({ code: "INVALID_PASSWORD" }, { status: 400 })));
  table.findUnique.mockResolvedValue(saved);
  table.create.mockResolvedValue({ id: "m1" });
  table.updateMany.mockResolvedValue({ count: 1 });
  table.deleteMany.mockResolvedValue({ count: 1 });
});

describe("who can change donation details", () => {
  const all = [["saveDonation", bank], ["showDonation", one], ["hideDonation", one], ["deleteDonation", one]];

  it.each(all)("%s refuses every role below Super Admin, before looking at the password", async (name, input) => {
    for (const role of ["VIEWER", "AUTHOR", "EDITOR", "ADMIN"]) {
      staff.role = role;
      expect(await actions[name](input)).toMatchObject({ ok: false, message: "Your role does not allow this." });
    }
    expect(proxied).not.toHaveBeenCalled();
    expect(wrote()).toBe(false);
  });

  it.each(all)("%s refuses a wrong or missing password, too many tries, and a failed check", async (name, input) => {
    expect((await actions[name]({ ...input, password: "wrong" })).message).toMatch(/not right/);
    expect((await actions[name]({ ...input, password: "" })).message).toMatch(/Enter your password/);
    for (const answer of [Response.json({}), Response.json({ status: false }), new Response("<html>"), new Response(null, { status: 502 })]) {
      proxied.mockResolvedValueOnce(answer);
      expect((await actions[name](input)).message).toMatch(/could not be checked/);
    }
    tries.mockResolvedValue([{ count: 6 }]);
    expect((await actions[name](input)).message).toMatch(/Too many/);
    expect(wrote()).toBe(false);
  });

  it.each(all)("%s works with the right password, and keeps it and full numbers out of the log", async (name, input) => {
    table.findUnique.mockResolvedValue({ ...saved, published: false });
    expect(await actions[name](input)).toMatchObject({ ok: true });
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/right|0000 1111/);
    expect(prisma.rateLimit.deleteMany).toHaveBeenCalled();
  });
});

describe("checking before showing", () => {
  it("adds new details as hidden, and an edit takes shown ones off the website", async () => {
    await actions.saveDonation(bank);
    expect(table.create.mock.calls[0][0].data).not.toHaveProperty("published");
    await actions.saveDonation({ ...bank, id: "m1", base, details: { ...details, accountNumber: "0000 1111 9999" } });
    expect(table.updateMany.mock.calls[0][0].data).toMatchObject({ published: false, verifiedAt: null, verifiedBy: null });
    expect(log.mock.calls[1][0].data).toMatchObject({ detail: { accountNumber: { before: "…2222", after: "…9999" } } });
  });

  it("changes nothing when nothing is different, and refuses stale work", async () => {
    expect((await actions.saveDonation({ ...bank, id: "m1", base })).message).toMatch(/nothing changed/);
    expect(table.updateMany).not.toHaveBeenCalled();
    table.updateMany.mockResolvedValue({ count: 0 });
    expect((await actions.showDonation(one)).message).toMatch(/Someone else/);
    expect(log).not.toHaveBeenCalled();
  });

  it("shows details only once someone says they checked them, and records who", async () => {
    expect((await actions.showDonation({ ...one, checked: false })).message).toMatch(/Tick the box/);
    await actions.showDonation(one);
    expect(table.updateMany.mock.calls[0][0].data).toMatchObject({ published: true, verifiedBy: "me", verifiedAt: expect.any(Date) });
  });

  it("asks the database only for checked details, and drops broken ones", async () => {
    table.findMany.mockResolvedValue([saved, { ...saved, id: "m2", details: {} }, { ...saved, id: "m3", kind: "other" }]);
    expect((await getCheckedMethods()).map((m) => m.id)).toEqual(["m1"]);
    expect(table.findMany.mock.calls[0][0].where).toEqual({ published: true, verifiedAt: { not: null } });
  });
});

describe("rules", () => {
  const problem = (more) => methodSchema.safeParse({ ...bank, details: { ...details, ...more } }).error?.issues[0].message;
  it("checks bank details and keeps the account number exactly as typed", () => {
    expect(methodSchema.parse(bank).details).toMatchObject({ accountNumber: "0000 1111 2222", currency: "UGX" });
    expect(problem({ accountNumber: "12<b>34" })).toMatch(/only letters, numbers/);
    expect(problem({ accountNumber: "" })).toBeTruthy();
    expect(problem({ swift: "ABC" })).toMatch(/8 or 11/);
    expect(problem({ currency: "shillings" })).toMatch(/three letters/);
  });
  it("accepts only PayPal's own addresses", () => {
    expect(paypalUrl("give@example.org", "USD")).toBe("https://www.paypal.com/donate/?business=give%40example.org&currency_code=USD");
    expect(paypalUrl("https://paypal.me/example", "USD")).toBe("https://paypal.me/example");
    for (const bad of ["https://paypal.com.evil.test/x", "https://evil.test/paypal.com", "http://www.paypal.com/x", "https://a@www.paypal.com/x", "https://www.paypal.com:8443/x", "javascript:alert(1)", "words"]) expect(paypalUrl(bad, "USD"), bad).toBeNull();
  });
  it("masks values", () => expect(["", "12345678", "123456789"].map(mask)).toEqual(["nothing", "a short value", "…6789"]));
});

it("shows checked details with copy buttons, and a plain note when there are none", () => {
  const { content } = parsePage({ content: [{ type: "Donate", props: { id: "d" } }] });
  const draw = (donations) => renderToStaticMarkup(<Blocks content={content} media={new Map()} donations={donations} />);
  const html = draw([saved, { id: "p", kind: "paypal", label: "PayPal", details: { account: "give@example.org", currency: "USD" } }]);
  expect(html).toContain("0000 1111 2222");
  expect(html.match(/b-copy/g)).toHaveLength(2);
  expect(html).toContain("https://www.paypal.com/donate/?business=give%40example.org");
  expect(html).not.toMatch(/SWIFT|Branch/);
  expect(draw([])).toMatch(/contact us/);
  expect(draw(undefined)).toMatch(/contact us/);
  expect(hasBlock(content, "Donate")).toBe(true);
  expect(hasBlock(content, "Form")).toBe(false);
});

it("keeps closed sign-in addresses closed, however they are written", async () => {
  const call = (...path) => route.POST(new Request("https://site.test/api/auth/x", { method: "POST", body: "{}" }), { params: Promise.resolve({ path }) });
  for (const path of [["sign-up", "email"], ["Admin", "create-user"], ["verify-password"], ["change-password"], ["x/../sign-up/email"], ["..", "admin"], [".", "verify-password"], ["x\\..\\admin"]]) {
    expect((await call(...path)).status, path.join(" ")).toBe(403);
  }
  expect(proxied).not.toHaveBeenCalled();
  for (const path of [["sign-in", "email"], ["callback", "google"], ["email-otp", "reset-password"]]) await call(...path);
  expect(proxied).toHaveBeenCalledTimes(3);
});
