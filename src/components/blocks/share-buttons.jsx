"use client";

import { useState } from "react";

const here = () => window.location.href.split(/[?#]/)[0];
const open = (address, values) => window.open(`${address}?${new URLSearchParams(values)}`, "_blank", "noopener,noreferrer");

/** Nothing is loaded from WhatsApp or Facebook. Their own page opens only when someone presses. */
export function ShareButtons({ message }) {
  const [words, setWords] = useState("Copy the link");
  async function copy() {
    try { await navigator.clipboard.writeText(here()); setWords("Link copied"); } catch { setWords("Could not copy"); }
    setTimeout(() => setWords("Copy the link"), 2500);
  }
  return (
    <div className="b-actions">
      <button suppressHydrationWarning type="button" className="b-button b-button-quiet" onClick={() => open("https://wa.me/", { text: [message, here()].filter(Boolean).join(" ") })}>Share on WhatsApp</button>
      <button suppressHydrationWarning type="button" className="b-button b-button-quiet" onClick={() => open("https://www.facebook.com/sharer/sharer.php", { u: here() })}>Share on Facebook</button>
      <button suppressHydrationWarning type="button" className="b-button b-button-quiet" onClick={copy}><span aria-live="polite">{words}</span></button>
    </div>
  );
}
