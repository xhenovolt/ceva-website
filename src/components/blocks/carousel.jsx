"use client";

import { Children, useEffect, useRef, useState } from "react";

/** A slide with a moving video stays longer, so that people see some of it. */
const FOR_VIDEO = 20;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Starting a video with sound stops the automatic movement.
 * A row of slides that swipes and scrolls natively, so it works before any script
 * loads. Buttons, dots and optional automatic movement are added on top.
 * @param {{ label: string, seconds?: number, variant?: string }} props `seconds` 0 means it never moves by itself
 */
export function Carousel({ label, seconds = 0, variant = "cards", children }) {
  const slides = Children.toArray(children);
  const track = useRef(null);
  const [stops, setStops] = useState(0);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [resting, setResting] = useState(false);
  const count = slides.length;

  // How many positions there are depends on how many slides fit side by side.
  useEffect(() => {
    const el = track.current;
    const measure = () => {
      const step = el.children[1] ? el.children[1].offsetLeft - el.children[0].offsetLeft : 0;
      const room = el.scrollWidth - el.clientWidth;
      setStops(step > 0 && room > 4 ? Math.round(room / step) + 1 : 0);
      setAt(step > 0 ? Math.round(el.scrollLeft / step) : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); el.removeEventListener("scroll", measure); };
  }, [count]);

  function go(index) {
    const el = track.current;
    const target = el.children[(index + stops) % stops];
    el.scrollTo({ left: target.offsetLeft - el.children[0].offsetLeft, behavior: reducedMotion() ? "auto" : "smooth" });
  }

  useEffect(() => {
    if (seconds && !reducedMotion()) {
      const start = setTimeout(() => setPlaying(true), 0);
      return () => clearTimeout(start);
    }
  }, [seconds]);

  useEffect(() => {
    if (!playing || resting || stops < 2) return;
    const wait = track.current.children[at]?.querySelector("[data-moving]") ? Math.max(seconds, FOR_VIDEO) : seconds;
    const timer = setTimeout(() => { if (!document.hidden) go(at + 1); }, wait * 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `go` only reads the values listed here
  }, [playing, resting, stops, at, seconds]);

  const moves = stops > 1;
  return (
    <div
      role="group" aria-roledescription="carousel" aria-label={label} className={`b-carousel b-carousel-${variant}`}
      onMouseEnter={() => setResting(true)} onMouseLeave={() => setResting(false)}
      onFocus={() => setResting(true)} onBlur={() => setResting(false)}
      onClickCapture={(event) => { if (event.target.closest(".b-player-start")) setPlaying(false); }}
      onPlayCapture={(event) => { if (!event.target.muted) setPlaying(false); }}
    >
      <ul ref={track} className="b-track" tabIndex={moves ? 0 : undefined} aria-label={moves ? `${label}, scroll sideways` : undefined}>
        {slides.map((slide, i) => <li key={i} aria-label={`${i + 1} of ${count}`}>{slide}</li>)}
      </ul>
      {moves && (
        <div className="b-controls">
          <button suppressHydrationWarning type="button" onClick={() => go(at - 1)} aria-label="Previous">←</button>
          <span className="b-dots" aria-hidden="true">{Array.from({ length: stops }, (_, i) => <i key={i} data-on={i === at || undefined} />)}</span>
          <button suppressHydrationWarning type="button" onClick={() => go(at + 1)} aria-label="Next">→</button>
          {seconds > 0 && <button suppressHydrationWarning type="button" onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>}
        </div>
      )}
    </div>
  );
}
