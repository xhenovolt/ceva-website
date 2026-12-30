import { expect, it, vi } from "vitest";
import { retryRead } from "@/lib/retry";

const dropped = Object.assign(new Error("closed"), { code: "P1017" });

it("tries a read once more when the connection had dropped", async () => {
  const query = vi.fn().mockRejectedValueOnce(dropped).mockResolvedValueOnce("row");
  expect(await retryRead({ operation: "findUnique", args: {}, query })).toBe("row");
  const down = vi.fn().mockRejectedValue(dropped);
  await expect(retryRead({ operation: "findMany", args: {}, query: down })).rejects.toBe(dropped);
  expect(down).toHaveBeenCalledTimes(2);
});

it("never repeats a write, or a read that failed for another reason", async () => {
  for (const [operation, error] of [["create", dropped], ["updateMany", dropped], ["findUnique", new Error("other")]]) {
    const query = vi.fn().mockRejectedValue(error);
    await expect(retryRead({ operation, args: {}, query })).rejects.toBe(error);
    expect(query).toHaveBeenCalledTimes(1);
  }
});
