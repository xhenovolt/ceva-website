import { describe, expect, it } from "vitest";
import { isShortVideo, mustCopy, photoAddress, videoSource } from "@/lib/media/address";

const ID = "dQw4w9WgXcQ";

describe("video addresses", () => {
  it.each([
    [`https://youtu.be/${ID}?si=x`, "YouTube", `youtube-nocookie.com/embed/${ID}?`], [`https://www.youtube.com/watch?v=${ID}&t=1`, "YouTube", ID], [`https://m.youtube.com/shorts/${ID}`, "YouTube", ID],
    ["https://vimeo.com/12345", "Vimeo", "/video/12345?dnt=1"], ["https://vimeo.com/12345/ab12cd", "Vimeo", "h=ab12cd&"],
    ["https://www.tiktok.com/@some.one/video/6718335390845095173?is_from=x", "TikTok", "player/v1/6718335390845095173?music_info=0"],
    ["https://www.facebook.com/watch/?v=123456", "Facebook", "href=https%3A%2F%2Fwww.facebook.com%2Fwatch%2F%3Fv%3D123456&"], ["https://web.facebook.com/ceva/videos/123456/", "Facebook", "videos%2F123456"], ["https://www.facebook.com/reel/123456", "Facebook", "reel%2F123456"],
  ])("plays %s", (address, from, part) => {
    expect(videoSource(address)).toMatchObject({ from });
    expect(videoSource(address).embed).toContain(part);
  });
  it("plays a video file with our own player", () => {
    expect(videoSource("https://files.example.org/a/film.MP4?x=1")).toMatchObject({ file: "https://files.example.org/a/film.MP4?x=1" });
    expect(videoSource("http://files.example.org/film.mp4")).toBeNull();
  });
  it.each([`https://youtube.com.evil.org/watch?v=${ID}`, `https://evil.org/?u=https://youtu.be/${ID}`, "javascript:alert(1)", "https://user:pass@youtu.be/dQw4w9WgXcQ", "https://www.facebook.com/ceva", "https://www.tiktok.com/@ceva", "about", ""])("refuses %s", (address) => expect(videoSource(address)).toBeNull());
  it("knows the short addresses of the apps, and only those", () => {
    for (const address of ["https://vm.tiktok.com/ZM1/", "https://fb.watch/abc/", "https://www.facebook.com/share/v/1A/", "https://www.tiktok.com/t/ZT1/"]) expect(isShortVideo(address)).toBe(true);
    for (const address of ["https://evil.org/vm.tiktok.com", "https://vm.tiktok.com.evil.org/x", "http://localhost/share/v/1", ""]) expect(isShortVideo(address)).toBe(false);
  });
});

describe("photo addresses", () => {
  it("accepts a photo, and finds the photo behind a Drive or Dropbox address", () => {
    expect(photoAddress(" https://example.org/a.jpg ")).toEqual({ url: "https://example.org/a.jpg" });
    expect(photoAddress("https://drive.google.com/file/d/AbC_1-2/view?usp=sharing").url).toBe("https://drive.google.com/thumbnail?id=AbC_1-2&sz=w1600");
    expect(photoAddress("https://www.dropbox.com/s/x/a.jpg?dl=0").url).toBe("https://www.dropbox.com/s/x/a.jpg?raw=1");
  });
  it("explains what to do with a post, and refuses anything unsafe", () => {
    expect(photoAddress("https://www.facebook.com/photo/?fbid=1").problem).toMatch(/Copy image address/);
    for (const bad of ["http://example.org/a.jpg", "javascript:alert(1)", "data:image/png;base64,AA", "/a.jpg", "https://a:b@example.org/a.jpg"]) expect(photoAddress(bad).url).toBeUndefined();
  });
  it("copies photos only from Facebook's and Instagram's own servers", () => {
    expect(mustCopy("https://scontent.febb2-1.fna.fbcdn.net/v/a.jpg")).toBe(true);
    for (const other of ["https://fbcdn.net.evil.org/a.jpg", "https://evilfbcdn.net/a.jpg", "https://localhost/a.jpg"]) expect(mustCopy(other)).toBe(false);
  });
});
