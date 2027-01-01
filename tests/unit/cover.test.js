import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/media/cover/[from]/[id]/route";

const get = () => GET(new Request("http://x/media/cover/youtube/dBAKexwa94c"), { params: Promise.resolve({ from: "youtube", id: "dBAKexwa94c" }) });
afterEach(() => vi.unstubAllGlobals());

describe("stills of videos elsewhere", () => {
  it("tries again, and does not remember a passing failure", async () => {
    const fetched = vi.fn().mockRejectedValue(new Error("slow"));
    vi.stubGlobal("fetch", fetched);
    const answer = await get();
    expect([answer.status, answer.headers.get("Cache-Control"), fetched.mock.calls.length]).toEqual([503, "no-store", 2]);
  });
  it("remembers that a still does not exist", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => new Response("", { status: 404 })));
    const answer = await get();
    expect([answer.status, answer.headers.get("Cache-Control")]).toEqual([404, "public, max-age=600"]);
  });
});
