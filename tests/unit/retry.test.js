import { expect, it, vi } from "vitest";
import { createRecent } from "@/lib/media/recent";
import { retryRead } from "@/lib/retry";

const dropped = Object.assign(new Error("closed"), { code: "P1017" });

it("tries a read again when the connection had dropped", async () => {
  const query = vi.fn().mockRejectedValueOnce(dropped).mockResolvedValueOnce("row");
  expect(await retryRead({ operation: "findUnique", args: {}, query })).toBe("row");
  const down = vi.fn().mockRejectedValue(dropped);
  await expect(retryRead({ operation: "findMany", args: {}, query: down })).rejects.toBe(dropped);
  expect(down).toHaveBeenCalledTimes(3);
  const slow = vi.fn().mockRejectedValueOnce(Object.assign(new Error("Authentication timed out"), { code: "P2039" })).mockResolvedValueOnce("row");
  expect(await retryRead({ operation: "findFirst", args: {}, query: slow })).toBe("row");
});

it("never repeats a write, or a read that failed for another reason", async () => {
  for (const [operation, error] of [["create", dropped], ["updateMany", dropped], ["findUnique", new Error("other")]]) {
    const query = vi.fn().mockRejectedValue(error);
    await expect(retryRead({ operation, args: {}, query })).rejects.toBe(error);
    expect(query).toHaveBeenCalledTimes(1);
  }
});

it("keeps recent pictures, makes each only once, and lets go of the oldest", async () => {
  const recent = createRecent(400);
  const make = vi.fn(async () => Buffer.alloc(100));
  await Promise.all([recent("a", make), recent("a", make)]);
  expect(make).toHaveBeenCalledTimes(1);
  for (const key of ["b", "c", "d", "e"]) await recent(key, make);
  await recent("e", make);
  expect(make).toHaveBeenCalledTimes(5);
  await recent("a", make);
  expect(make).toHaveBeenCalledTimes(6);
  await expect(recent("z", async () => { throw new Error("gone"); })).rejects.toThrow("gone");
  expect((await recent("z", make)).length).toBe(100);
});
