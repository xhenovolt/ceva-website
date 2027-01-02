"use client";

import { Children, useEffect, useRef, useState } from "react";

/** How often the clock of a moving carousel ticks, in milliseconds. */
const TICK = 250;
/** With more places than this, a number is shown in place of dots. */
const MANY = 12;
/** A video that someone plays, with its sound. The carousel waits until it is over or closed. */
const WATCHED = ".b-playing, [data-sound]";
/** What a mouse can hold a big slide with. A video that waits to be pressed covers the whole slide, so it does not count. */
const HOLDS = "a:not(.b-player-start, .b-moving-link), button";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A row of slides that swipes and scrolls natively, so it works before any script
 * loads. Buttons, dots and optional automatic movement are added on top.
 * @param {{ label: string, seconds?: number, filmSeconds?: number, variant?: string }} props `seconds` 0 means it never
 * moves by itself. `filmSeconds` is how long a slide stays whose video plays by itself; 0 means as long as the others.
 */
export function Carousel({ label, seconds = 0, filmSeconds = 0, variant = "cards", children }) {
  const slides = Children.toArray(children);
  const track = useRef(null);
  const [stops, setStops] = useState(0);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const resting = useRef(false);
  const dots = useRef(null);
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

  // A clock that keeps ticking. It waits for a mouse, for someone using the keyboard, and for a video with sound.
  // Whatever holds the carousel only stops the count, so it always goes on afterwards.
  useEffect(() => {
    if (!playing || stops < 2) return;
    let passed = 0;
    const clock = setInterval(() => {
      const el = track.current;
      if (document.hidden || resting.current || el.querySelector(WATCHED) || el.parentElement.querySelector(":focus-visible")) return;
      const wait = (filmSeconds && el.children[at]?.querySelector("[data-moving]") ? filmSeconds : seconds) * 1000;
      passed += TICK;
      dots.current?.style.setProperty("--done", Math.min(1, passed / wait));
      if (passed < wait) return;
      passed = 0;
      go(at + 1);
    }, TICK);
    const shown = dots.current;
    return () => { clearInterval(clock); shown?.style.removeProperty("--done"); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `go` only reads the values listed here
  }, [playing, stops, at, seconds, filmSeconds]);

  const moves = stops > 1;
  const big = variant.startsWith("slides");
  return (
    <div
      role="group" aria-roledescription="carousel" aria-label={label} className={`b-carousel b-carousel-${variant}`}
      // A finger leaves no pointer behind, so only a mouse can hold it. Big slides fill the screen, so there only their links and buttons do.
      onPointerOver={(event) => { resting.current = event.pointerType === "mouse" && (!big || Boolean(event.target.closest(HOLDS))); }}
      onPointerLeave={() => { resting.current = false; }}
    >
      <ul ref={track} className="b-track" tabIndex={moves ? 0 : undefined} aria-label={moves ? `${label}, scroll sideways` : undefined}>
        {slides.map((slide, i) => <li key={i} aria-label={`${i + 1} of ${count}`}>{slide}</li>)}
      </ul>
      {moves && (
        <div className="b-controls">
          <button suppressHydrationWarning type="button" onClick={() => go(at - 1)} aria-label="Previous">←</button>
          {stops > MANY ? <span ref={dots} className="b-count" aria-hidden="true">{at + 1} / {stops}</span> : <span ref={dots} className="b-dots" aria-hidden="true">{Array.from({ length: stops }, (_, i) => <i key={i} data-on={i === at || undefined} />)}</span>}
          <button suppressHydrationWarning type="button" onClick={() => go(at + 1)} aria-label="Next">→</button>
          {seconds > 0 && <button suppressHydrationWarning type="button" onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>}
        </div>
      )}
    </div>
  );
}
