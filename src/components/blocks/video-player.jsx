"use client";

import { useEffect, useRef, useState } from "react";

const AFTER_LOAD = { "www.youtube-nocookie.com": { event: "listening", id: 1, channel: "widget" }, "player.vimeo.com": { method: "addEventListener", value: "ended" } };

/** Whether a player says that its video is over. Each maker says it in its own way. */
function isOver(message) {
  let data = message;
  if (typeof data === "string") try { data = JSON.parse(data); } catch { return false; }
  return data?.event === "ended" || data?.info?.playerState === 0 || (data?.event === "onStateChange" && data.info === 0) || (data?.type === "onStateChange" && data.value === 0);
}

/** Whether a video is at its end long before it can have played that far, as a live broadcast is. */
export const atTheEndTooSoon = ({ length, currentTime, since }) => length > 20 && currentTime > length - 10 && since / 1000 < length / 2;

/** People who asked for less movement or less data press play themselves. */
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean(navigator.connection?.saveData);

/** YouTube shows its title and marks for about three seconds after every start, so our cover stays that long. */
const TITLE_GONE = 3600;
/** It starts again this many seconds before the end, after our cover has faded in. Once over, YouTube shows other videos. */
const NEAR_END = 1.4;
const FADE = 600;
/** Only one video plays by itself at a time. The others wait for their turn. */
const waiting = new Set();
let current = null;
function giveWay(me) {
  waiting.delete(me);
  if (current !== me) return;
  current = null;
  const [next] = waiting;
  if (next) { waiting.delete(next); current = next; next(true); }
}
function askTurn(me) {
  if (current === me) return;
  if (current) return void waiting.add(me);
  current = me;
  me(true);
}

/** A YouTube video that plays over and over without sound, like a moving picture. */
function Moving({ src, title, onSound, children }) {
  const frame = useRef(null);
  const [shown, setShown] = useState(false);
  const [paused, setPaused] = useState(false);
  const { origin } = new URL(src);

  useEffect(() => {
    let timer, state, length = 0, live = false, began = Date.now();
    const showLater = (wait) => { clearTimeout(timer); timer = setTimeout(() => setShown(true), wait); };
    const say = (func, args = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), origin);
    function again() {
      setShown(false);
      clearTimeout(timer);
      began = Date.now();
      timer = setTimeout(() => { say("seekTo", [0, true]); say("playVideo"); showLater(TITLE_GONE); }, FADE);
    }
    const listen = (event) => {
      if (event.source !== frame.current?.contentWindow || event.origin !== origin) return;
      let data = event.data;
      if (typeof data === "string") try { data = JSON.parse(data); } catch { return; }
      clearInterval(asking);
      const { playerState: now, duration, currentTime, videoData } = data?.info ?? {};
      if (duration) length = duration;
      // A broadcast that is going on is always at its end, so it must not start again. Others start at the beginning and need time to get there.
      live ||= Boolean(videoData?.isLive) || atTheEndTooSoon({ length, currentTime, since: Date.now() - began });
      if (!live && length > NEAR_END * 2 && currentTime > length - NEAR_END) { length = 0; again(); }
      if (now === undefined || now === state) return;
      state = now;
      // While it loads or stops, people see our cover and not a black box.
      if (now === 0) again();
      else if (now === 1) showLater(TITLE_GONE);
      else if (now !== 3) { clearTimeout(timer); setShown(false); }
    };
    window.addEventListener("message", listen);
    // The player may not be ready the first time, so this asks until it answers.
    const asking = setInterval(() => frame.current?.contentWindow?.postMessage(JSON.stringify(AFTER_LOAD["www.youtube-nocookie.com"]), origin), 700);
    return () => { clearInterval(asking); clearTimeout(timer); window.removeEventListener("message", listen); };
  }, [origin]);

  function toggle() {
    frame.current.contentWindow.postMessage(JSON.stringify({ event: "command", func: paused ? "playVideo" : "pauseVideo", args: [] }), origin);
    setPaused(!paused);
  }
  return (
    <>
      <span className="b-moving-box"><iframe
        ref={frame} className="b-moving" src={`${src}&autoplay=1&mute=1&disablekb=1&fs=0`} title={title || "Video"} tabIndex={-1} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" /></span>
      <span className="b-moving-cover" data-gone={(shown && !paused) || undefined}>{children}</span>
      <span className="b-moving-tools">
        <button type="button" onClick={toggle}><span aria-hidden="true">{paused ? "▶" : "❚❚"}</span><span className="sr-only">{paused ? "Play video" : "Pause video"}</span></button>
        <button type="button" onClick={onSound}>Play with sound</button>
      </span>
    </>
  );
}

/**
 * With `auto`, a YouTube video starts by itself without sound while it is in view. Otherwise nothing
 * is loaded from YouTube, TikTok, Vimeo or Facebook until someone presses play. Until then, and again when the video is over, people see our own
 * cover instead of the maker's. Without scripts, the link opens the video itself.
 * `children` is an optional picture to show first, and `cover` the still to use without one.
 */
export function VideoPlayer({ src, url, title, cover, priority, sizes = "100vw", style, auto = false, children }) {
  const [playing, setPlaying] = useState(false);
  const [noCover, setNoCover] = useState(false);
  const frame = useRef(null);
  const box = useRef(null);
  const start = useRef(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!auto || playing || calm()) return;
    const turn = (on) => setMoving(on);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.5) return askTurn(turn);
      giveWay(turn);
      setMoving(false);
    }, { threshold: [0, 0.5] });
    observer.observe(start.current);
    return () => { observer.disconnect(); giveWay(turn); setMoving(false); };
  }, [auto, playing]);

  useEffect(() => {
    if (!playing) return;
    const listen = (event) => { if (event.source === frame.current?.contentWindow && event.origin === new URL(src).origin && isOver(event.data)) { if (document.fullscreenElement) document.exitFullscreen(); setPlaying(false); } };
    window.addEventListener("message", listen);
    // In a carousel, a video that was moved out of sight must not go on talking.
    const away = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && !document.fullscreenElement) setPlaying(false); });
    if (box.current.closest(".b-track")) away.observe(box.current);
    return () => { away.disconnect(); window.removeEventListener("message", listen); };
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
  // eslint-disable-next-line @next/next/no-img-element -- a small still from our own address
  const still = children || (cover && !noCover && <img src={cover} srcSet={`${cover}?w=640 640w, ${cover} 1280w`} sizes={sizes} alt="" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} ref={(img) => { if (img?.complete && !img.naturalWidth) setNoCover(true); }} onError={() => setNoCover(true)} />);
  const press = (className, more) => (
    <a className={className} href={url} onClick={(event) => { event.preventDefault(); setPlaying(true); }} {...more}>
      {still}
      <span className="b-play"><span className="sr-only">Play {title || "the video"}</span></span>
    </a>
  );
  if (!auto) return press("b-player b-player-start", { style });
  // The outer box stays the same while what is in it changes, because its place on the screen is watched.
  return (
    <span ref={start} className="b-player b-player-start" data-moving style={style}>
      {moving ? <Moving src={src} title={title} onSound={() => setPlaying(true)}>{still}</Moving> : press("b-moving-link")}
    </span>
  );
}
