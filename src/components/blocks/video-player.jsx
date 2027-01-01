"use client";

import { useEffect, useRef, useState } from "react";

const AFTER_LOAD = { "www.youtube-nocookie.com": { event: "listening", id: 1, channel: "widget" }, "player.vimeo.com": { method: "addEventListener", value: "ended" } };

/** Whether a player says that its video is over. Each maker says it in its own way. */
function isOver(message) {
  let data = message;
  if (typeof data === "string") try { data = JSON.parse(data); } catch { return false; }
  return data?.event === "ended" || data?.info?.playerState === 0 || (data?.event === "onStateChange" && data.info === 0) || (data?.type === "onStateChange" && data.value === 0);
}

/**
 * Loads nothing from YouTube, TikTok, Vimeo or Facebook until someone presses play, which saves
 * data and keeps visits private. Until then, and again when the video is over, people see our own
 * cover instead of the maker's. Without scripts, the link opens the video itself.
 * `children` is an optional picture to show first, and `cover` the still to use without one.
 */
export function VideoPlayer({ src, url, title, cover, priority, sizes = "100vw", style, children }) {
  const [playing, setPlaying] = useState(false);
  const [noCover, setNoCover] = useState(false);
  const frame = useRef(null);
  const box = useRef(null);

  useEffect(() => {
    if (!playing) return;
    const listen = (event) => { if (event.source === frame.current?.contentWindow && event.origin === new URL(src).origin && isOver(event.data)) { if (document.fullscreenElement) document.exitFullscreen(); setPlaying(false); } };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [playing, src]);

  if (playing) {
    const { host, origin } = new URL(src);
    return (
      <span className="b-playing" ref={box}>
        <iframe
          ref={frame} className="b-player" src={`${src}${src.includes("?") ? "&" : "?"}autoplay=1`} title={title || "Video"} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
          onLoad={(e) => { if (AFTER_LOAD[host]) e.currentTarget.contentWindow.postMessage(JSON.stringify(AFTER_LOAD[host]), origin); }}
        />
        <span className="b-playing-tools">
          <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current.requestFullscreen?.()?.catch(() => {}))}>Full screen</button>
          <button type="button" onClick={() => setPlaying(false)}>Close video</button>
        </span>
      </span>
    );
  }
  return (
    <a className="b-player b-player-start" style={style} href={url} onClick={(event) => { event.preventDefault(); setPlaying(true); }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small still from our own address */}
      {children || (cover && !noCover && <img src={cover} srcSet={`${cover}?w=640 640w, ${cover} 1280w`} sizes={sizes} alt="" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} ref={(img) => { if (img?.complete && !img.naturalWidth) setNoCover(true); }} onError={() => setNoCover(true)} />)}
      <span className="b-play"><span className="sr-only">Play {title || "the video"}</span></span>
    </a>
  );
}
