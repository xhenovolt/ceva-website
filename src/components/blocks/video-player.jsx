"use client";

import { useState } from "react";

/**
 * Loads nothing from YouTube or Vimeo until someone presses play, which saves data
 * and keeps visits private. Without scripts, the link opens the video itself.
 * `children` is an optional picture to show first.
 */
export function VideoPlayer({ src, url, title, children }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return <iframe className="b-player" src={`${src}${src.includes("?") ? "&" : "?"}autoplay=1`} title={title || "Video"} allow="autoplay; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />;
  }
  return (
    <a className="b-player b-player-start" href={url} onClick={(event) => { event.preventDefault(); setPlaying(true); }}>
      {children}
      <span><span aria-hidden="true">▶</span> Play<span className="sr-only"> {title || "the video"}</span></span>
    </a>
  );
}
