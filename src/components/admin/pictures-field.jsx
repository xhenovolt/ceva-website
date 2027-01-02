"use client";

import { useId } from "react";
import { initialValues } from "@/lib/blocks/fields";
import { groupsOf } from "@/lib/blocks/groups";
import { FrameField } from "./frame-field";
import { inputClass, quietButton } from "./styles";
import { MediaField } from "./media-field";
import { VideoLink } from "./video-link";

/** Photos and videos of an entry, each with an optional caption, in the order that visitors see. */
export function PicturesField({ f, value, onChange }) {
  const list = useId();
  const room = f.max - value.length;
  const change = (i, part) => onChange(value.map((item, n) => (n === i ? { ...item, ...part } : item)));
  const remove = (i) => onChange(value.filter((_, n) => n !== i));
  const add = (items) => onChange([...value, ...items.map((part) => ({ ...initialValues(f.fields), ...part }))].slice(0, f.max));
  function move(i, by) {
    const next = [...value];
    next.splice(i + by, 0, ...next.splice(i, 1));
    onChange(next);
  }
  const small = `${quietButton} min-w-11 text-sm`;
  return (
    <div className="space-y-3">
      <p className="font-semibold">{f.label}{f.required && <span className="font-normal"> (needed)</span>}</p>
      <ol className="adm-list empty:hidden">
        {value.map((item, i) => {
          const name = `${item.video || !item.picture ? "Video" : "Photo"} ${i + 1}`;
          return (
            <li key={i} className="space-y-2 py-3">
              {item.video ? <MediaField kind="video" label={name} value={item.video} onChange={(video) => (video ? change(i, { video }) : remove(i))} />
                : item.picture ? <MediaField kind="image" label={name} value={item.picture} onChange={(picture) => (picture ? change(i, { picture }) : remove(i))} />
                  : <VideoLink label={`${name}: address (YouTube, TikTok, Facebook, Vimeo or MP4)`} value={item.videoUrl} onChange={(videoUrl) => change(i, { videoUrl })} />}
              <details>
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Size and position</summary>
                <FrameField value={item.frame} onChange={(frame) => change(i, { frame })} ratio="4x3" picture={item.video || item.videoUrl ? null : item.picture} film={item.video} address={item.videoUrl} />
              </details>
              <details open={Boolean(item.group || item.about) || undefined}>
                <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Group and more words</summary>
                <label className="block text-sm font-semibold">Group<input value={item.group} maxLength={f.fields.group.max} list={list} placeholder="Education" onChange={(e) => change(i, { group: e.target.value })} className={`${inputClass} font-normal`} /></label>
                <label className="mt-2 block text-sm font-semibold">More about it<textarea rows={2} value={item.about} maxLength={f.fields.about.max} onChange={(e) => change(i, { about: e.target.value })} className={`${inputClass} font-normal`} /></label>
              </details>
              <div className="flex flex-wrap items-end gap-2">
                <label className="grow text-sm font-semibold">Caption (optional)
                  <input suppressHydrationWarning value={item.caption} maxLength={f.fields.caption.max} onChange={(e) => change(i, { caption: e.target.value })} className={`${inputClass} font-normal`} />
                </label>
                <button type="button" className={small} disabled={i === 0} aria-label={`Move ${name} up`} onClick={() => move(i, -1)}>↑</button>
                <button type="button" className={small} disabled={i === value.length - 1} aria-label={`Move ${name} down`} onClick={() => move(i, 1)}>↓</button>
                {!item.picture && !item.video && <button type="button" className={small} onClick={() => remove(i)}>Remove</button>}
              </div>
            </li>
          );
        })}
      </ol>
      <datalist id={list}>{groupsOf(value).map(({ key, name }) => <option key={key} value={name} />)}</datalist>
      {room > 0 && (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <MediaField kind="image" words="Add photos" value={null} onAdd={(pictures) => add(pictures.map((picture) => ({ picture })))} />
          <MediaField kind="video" words="Add a video" value={null} onChange={(video) => video && add([{ video }])} />
          <button type="button" className={quietButton} onClick={() => add([{}])}>Add by video address</button>
        </div>
      )}
    </div>
  );
}
