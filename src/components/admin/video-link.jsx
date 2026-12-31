"use client";

import { useEffect, useId, useState } from "react";
import { findShortVideo } from "@/app/admin/(panel)/media/actions";
import { isShortVideo, videoSource } from "@/lib/media/address";
import { inputClass, quietButton } from "./styles";

/** Shows the video of an address, so nobody has to open the website to see whether it works. */
export function VideoPreview({ address }) {
  const [playing, setPlaying] = useState(false);
  const [bad, setBad] = useState(false);
  const source = videoSource(address);
  if (!source) return null;
  const look = "aspect-video w-full max-w-md rounded-lg bg-black object-contain";
  if (source.file) return bad ? <p className="text-sm text-warn">No video could be loaded from this address.</p> : <video src={source.file} controls preload="metadata" playsInline className={look} onError={() => setBad(true)} />;
  return (
    <div className="max-w-md">
      {playing || (!source.cover || bad) ? <iframe src={`${source.embed}${playing ? "&autoplay=1" : ""}`} title="Preview of the video" allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" className={look} /> : (
        <button type="button" onClick={() => setPlaying(true)} aria-label="Play the preview" className="relative block w-full cursor-pointer">
          {/* eslint-disable-next-line @next/next/no-img-element -- a still from our own address */}
          <img src={source.cover} alt="" className={look} onError={() => setBad(true)} />
          <span aria-hidden="true" className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-panel pl-1 text-xl text-brand shadow-lg">▶</span>
        </button>
      )}
      <p className="mt-1 text-sm text-dim">Video from {source.from}.{!source.cover && " Choose a picture as well. Visitors see it before they press play."}</p>
    </div>
  );
}

/** The address of a video elsewhere, with a preview as soon as it is typed. */
export function VideoLink({ id, label, value, onChange, placeholder = "https://…", disabled, describedBy }) {
  const own = useId();
  const [state, setState] = useState(null);
  const short = isShortVideo(value);

  useEffect(() => {
    if (!short) return;
    let gone = false;
    const timer = setTimeout(async () => {
      const result = await findShortVideo({ address: value.trim() }).catch(() => ({ ok: false, message: "This address could not be checked. Check your connection." }));
      if (gone) return;
      if (result.ok) onChange(result.address); else setState({ for: value, message: result.message });
    }, 500);
    return () => { gone = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the address decides; onChange is new on every render
  }, [value, short]);

  const words = !value ? "" : short ? (state?.for === value ? state.message : "Looking for the video…")
    : videoSource(value) ? "" : "No video found here yet. Paste the address of one YouTube, TikTok, Facebook or Vimeo video, or of an MP4 file.";
  return (
    <div className="space-y-2 text-base text-ink">
      {label && <label htmlFor={id ?? own} className="block text-sm font-semibold">{label}</label>}
      <input suppressHydrationWarning id={id ?? own} type="url" inputMode="url" disabled={disabled} aria-describedby={describedBy} value={value ?? ""} placeholder={placeholder} maxLength={500} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      <p role="status" className="text-sm text-warn empty:hidden">{words}</p>
      {value && <VideoPreview key={value} address={value} />}
      {value && <button type="button" className={quietButton} onClick={() => onChange("")}>Remove address</button>}
    </div>
  );
}
