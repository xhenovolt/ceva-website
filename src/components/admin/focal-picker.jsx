"use client";

import { useState } from "react";
import { inputClass } from "./fields";

const PREVIEWS = [["1 / 1", "Square"], ["16 / 9", "Wide"], ["3 / 4", "Tall"]];

/** Click the most important spot; every crop keeps it in view. Sliders do the same by keyboard. */
export function FocalPicker({ src, width, height, focalX, focalY }) {
  const [point, setPoint] = useState({ x: focalX, y: focalY });
  const position = `${point.x * 100}% ${point.y * 100}%`;

  function pick(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const at = (value, start, size) => Math.min(1, Math.max(0, Math.round(((value - start) / size) * 100) / 100));
    setPoint({ x: at(event.clientX, box.left, box.width), y: at(event.clientY, box.top, box.height) });
  }

  return (
    <fieldset className="space-y-3">
      <legend className="font-semibold">Most important spot</legend>
      <p className="text-sm text-slate-600">Click a face or the main subject. When the picture is cropped to fit, this spot stays in view.</p>
      <div className="relative inline-block cursor-crosshair" onClick={pick}>
        {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
        <img src={src} alt="" width={width} height={height} className="block h-auto max-h-96 w-auto max-w-full" />
        <span aria-hidden="true" className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-blue-700/60 shadow-[0_0_0_2px_#000]" style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }} />
      </div>
      <div className="grid max-w-md grid-cols-2 gap-4">
        {[["focalX", "Left to right", "x"], ["focalY", "Top to bottom", "y"]].map(([name, label, axis]) => (
          <label key={name} className="text-sm">
            {label}
            <input type="range" name={name} min="0" max="1" step="0.01" value={point[axis]} onChange={(e) => setPoint({ ...point, [axis]: Number(e.target.value) })} className={`${inputClass} px-0`} suppressHydrationWarning />
          </label>
        ))}
      </div>
      <div className="flex items-end gap-4">
        {PREVIEWS.map(([ratio, label]) => (
          <figure key={ratio}>
            {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
            <img src={src} alt="" className="h-24 object-cover" style={{ aspectRatio: ratio, objectPosition: position }} />
            <figcaption className="text-sm">{label}</figcaption>
          </figure>
        ))}
      </div>
    </fieldset>
  );
}
