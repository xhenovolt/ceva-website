"use client";

import { inputClass, quietButton } from "./styles";
import { MediaField } from "./media-field";

/** The pictures of an album, each with an optional caption. */
export function PicturesField({ f, value, onChange }) {
  const change = (i, part) => onChange(value.map((item, n) => (n === i ? { ...item, ...part } : item)));
  function move(i, by) {
    const next = [...value];
    next.splice(i + by, 0, ...next.splice(i, 1));
    onChange(next);
  }
  const small = `${quietButton} min-w-11 text-sm`;
  return (
    <div className="space-y-3">
      <ol className="adm-list empty:hidden">
        {value.map((item, i) => (
          <li key={i} className="space-y-2 py-3">
            <MediaField kind="image" label={`Picture ${i + 1}`} value={item.picture} onChange={(picture) => (picture ? change(i, { picture }) : onChange(value.filter((_, n) => n !== i)))} />
            <div className="flex flex-wrap items-end gap-2">
              <label className="grow text-sm font-semibold">Caption (optional)
                <input suppressHydrationWarning value={item.caption} maxLength={f.fields.caption.max} onChange={(e) => change(i, { caption: e.target.value })} className={`${inputClass} font-normal`} />
              </label>
              <button type="button" className={small} disabled={i === 0} aria-label={`Move picture ${i + 1} up`} onClick={() => move(i, -1)}>↑</button>
              <button type="button" className={small} disabled={i === value.length - 1} aria-label={`Move picture ${i + 1} down`} onClick={() => move(i, 1)}>↓</button>
            </div>
          </li>
        ))}
      </ol>
      {value.length < f.max && <MediaField kind="image" label={value.length ? "Add more" : `${f.label} (needed)`} value={null} onAdd={(pictures) => onChange([...value, ...pictures.map((picture) => ({ picture, caption: "" }))].slice(0, f.max))} />}
    </div>
  );
}
