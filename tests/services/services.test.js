import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { suggestClearerText } from "@/lib/ai";
import { prisma } from "@/lib/prisma";
import { getStorage } from "@/lib/storage";

describe("database", () => {
  afterAll(() => prisma.$disconnect());

  it("answers a query through the app's Prisma client", async () => {
    const [row] = await prisma.$queryRaw`select current_database() as db, 1 + 1 as two`;
    expect(row).toEqual({ db: "neondb", two: 2 });
  });
});

describe("storage", () => {
  const key = `service-check/${randomUUID()}.txt`;

  it("uploads, reads back, refuses the public, and deletes", async () => {
    const files = getStorage();
    await files.upload(key, "CEVA storage check", { contentType: "text/plain" });
    try {
      const file = await files.download(key);
      expect(Buffer.from(await file.arrayBuffer()).toString()).toBe("CEVA storage check");
      const open = await fetch(`${process.env.AWS_ENDPOINT_URL_S3}/uploads/${key}`);
      expect(open.status, "an anonymous visitor must not be able to read the bucket").not.toBe(200);
    } finally {
      await files.delete(key);
    }
    expect(await files.exists(key)).toBe(false);
  });
});

describe("AI gateway", () => {
  it("returns clearer text", async () => {
    const text = await suggestClearerText("We do home visits to confirm and take records.");
    expect(text.length).toBeGreaterThan(5);
  });
});
