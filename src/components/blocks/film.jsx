"use client";

import { useEffect, useRef, useState } from "react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean(navigator.connection?.saveData);

/**
 * A video from CEVA's own library. `silent` ones play by themselves without sound while they are
 * in view, except for people who asked for less movement or less data. Others wait for the button.
 * A video that is out of view always stops.
 */
export function Film({ src, label, poster, silent, fit, style }) {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const wanted = useRef(silent);

  useEffect(() => {
    const el = video.current;
    if (silent && calm()) wanted.current = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.5) el.pause();
      else if (silent && wanted.current) el.play().catch(() => {});
    }, { threshold: [0, 0.5] });
    observer.observe(el);
    return () => observer.disconnect();
  }, [silent]);

  function toggle() {
    const el = video.current;
    wanted.current = el.paused;
    if (el.paused) el.play().catch(() => {}); else el.pause();
  }

  return (
    <div className="b-film" data-moving={silent || undefined} data-fit={fit} style={style} data-sound={(playing && !silent) || undefined}>
      <video
        ref={video} src={poster ? src : `${src}#t=0.1`} poster={poster} aria-label={label} playsInline muted={silent} loop={silent}
        controls={playing && !silent} preload={poster ? "none" : "metadata"} onPlay={() => setPlaying(true)} onPause={(e) => { if (!e.currentTarget.seeking) setPlaying(false); }}
      />
      {(silent || !playing) && (
        <button suppressHydrationWarning type="button" className={silent ? "b-film-button" : "b-film-press"} onClick={toggle}>
          {silent && <span aria-hidden="true">{playing ? "❚❚" : "▶"} </span>}<span className={silent ? undefined : "sr-only"}>{playing ? "Pause video" : "Play video"}</span>
        </button>
      )}
    </div>
  );
}
