import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/media/cover/[from]/[id]/route";

const get = (id = "dBAKexwa94c") => GET(new Request(`http://x/media/cover/youtube/${id}`), { params: Promise.resolve({ from: "youtube", id }) });
afterEach(() => vi.unstubAllGlobals());

describe("stills of videos elsewhere", () => {
  it("tries again, and does not remember a passing failure", async () => {
    const fetched = vi.fn().mockRejectedValue(new Error("slow"));
    vi.stubGlobal("fetch", fetched);
    const answer = await get();
    expect([answer.status, answer.headers.get("Cache-Control"), fetched.mock.calls.length]).toEqual([503, "no-store", 3]);
  });
  it("takes the small still when the large one is too slow, and makes it only once", async () => {
    const small = await sharp({ create: { width: 480, height: 360, channels: 3, background: "#3366aa" } }).jpeg().toBuffer();
    const fetched = vi.fn(async (url) => { if (String(url).includes("maxres")) throw new Error("slow"); return new Response(small); });
    vi.stubGlobal("fetch", fetched);
    expect([(await get("small000000")).status, (await get("small000000")).status, fetched.mock.calls.length]).toEqual([200, 200, 2]);
  });
  it("remembers that a still does not exist", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => new Response("", { status: 404 })));
    const answer = await get();
    expect([answer.status, answer.headers.get("Cache-Control")]).toEqual([404, "public, max-age=600"]);
  });
});
