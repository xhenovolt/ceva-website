"use client";

import "@/components/blocks/frame.css";
import { useId, useRef } from "react";
import { videoSource } from "@/lib/media/address";
import { FITS, framing, MAX_ZOOM, spotOf, USUAL_FRAME } from "@/lib/media/frame";
import { coverUrl, mediaUrl, RATIOS } from "@/lib/media/rules";
import { quietButton } from "./styles";

const within = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

/** The picture in a space of the right shape. Dragging it moves the part that shows. */
function Preview({ value, onChange, ratio, picture, film, address }) {
  const from = useRef(null);
  const media = film || picture;
  const shape = RATIOS[ratio] ?? 4 / 3;
  const { fit, style } = framing(value, media, shape);
  const source = !media && videoSource(address);
  const src = picture && mediaUrl(picture.id, { w: 960, v: picture.v });
  const start = spotOf(value, media, shape);
  if (!media && !source?.cover) return null;
  return (
    <div
      className="b-frame cursor-move touch-none rounded-lg select-none" data-fit={fit} style={{ "--shape": shape, ...style }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { ...start, left: e.clientX, top: e.clientY }; }}
      onPointerMove={(e) => {
        if (!from.current) return;
        const { width, height } = e.currentTarget.getBoundingClientRect();
        onChange({ ...value, x: within(from.current.x - (e.clientX - from.current.left) / width), y: within(from.current.y - (e.clientY - from.current.top) / height) });
      }}
      onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}
    >
      {/* eslint-disable @next/next/no-img-element -- private files, served by our own route */}
      {fit === "whole" && src && <img src={mediaUrl(picture.id, { w: 320, v: picture.v })} alt="" className="b-frame-back" draggable={false} />}
      {film && !coverUrl(film) ? <video src={`${mediaUrl(film.id, { v: film.v })}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-label="Preview" /> : <img src={coverUrl(film) ?? src ?? source.cover} alt="Preview" draggable={false} />}
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}

/** Fill or show all, zoom, and which part shows. With a picture it also shows the result. */
export function FrameField({ label, value: given, onChange, ratio, picture, film, address }) {
  const id = useId();
  const value = { ...USUAL_FRAME, ...given };
  const spot = spotOf(value, film || picture, RATIOS[ratio] ?? 4 / 3);
  const sliders = [
    ["zoom", "Zoom", 1, MAX_ZOOM, value.zoom, `${Math.round(value.zoom * 100)}%`],
    ["x", "Left to right", 0, 1, spot.x],
    ["y", "Top to bottom", 0, 1, spot.y],
  ];
  return (
    <fieldset className="space-y-3 text-base text-ink">
      {label && <legend className="mb-1 text-sm font-semibold">{label}</legend>}
      {ratio && <Preview value={value} onChange={onChange} ratio={ratio} picture={picture} film={film} address={address} />}
      {ratio && <p className="text-sm text-dim">Drag to choose the part that shows. Screens differ, so leave some room around faces.</p>}
      <div className="flex flex-wrap gap-2">
        {Object.entries(FITS).map(([fit, words]) => (
          <label key={fit} className={`${quietButton} inline-flex cursor-pointer items-center gap-2 has-checked:border-brand has-checked:bg-brand-soft has-focus-visible:outline-3 has-focus-visible:outline-brand`}>
            <input type="radio" name={id} className="sr-only" checked={value.fit === fit} onChange={() => onChange({ ...value, fit })} />{words}
          </label>
        ))}
      </div>
      {sliders.map(([name, words, min, max, now, shown]) => (
        <label key={name} className="block text-sm font-semibold">{words}{shown && ` (${shown})`}
          <input type="range" min={min} max={max} step={name === "zoom" ? 0.05 : 0.01} value={now} onChange={(e) => onChange({ ...value, [name]: Number(e.target.value) })} className="block h-11 w-full cursor-pointer accent-brand" />
        </label>
      ))}
      <button type="button" className={quietButton} onClick={() => onChange(USUAL_FRAME)}>Back to usual</button>
    </fieldset>
  );
}
