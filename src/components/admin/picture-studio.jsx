"use client";

import "@/components/blocks/blocks.css";
import { useId, useRef, useState } from "react";
import { publishNow, saveDraft } from "@/app/admin/(panel)/pages/actions";
import { addAddress, addFilm, addPictures, insertFilm, insertFree, insertPictures, movePicture, picturePlaces, setFilm, setFilmAddress, setFrame, setPicture, setPlaced, setWords } from "@/lib/blocks/pictures";
import { WIDTHS_OF_SECTION } from "@/lib/blocks/fields";
import { groupsOf } from "@/lib/blocks/groups";
import { mediaUrl } from "@/lib/media/rules";
import { buttonClass, inputClass, quietButton } from "./styles";
import { BLOCKS } from "@/components/blocks";
import { drawBlock, FreeDialog } from "./free-window";
import { FrameField } from "./frame-field";
import { MediaField } from "./media-field";
import { Thumb } from "./thumb";
import { VideoLink } from "./video-link";
import { Badge } from "./ui";
import { useAutosave } from "./use-autosave";

const known = (files) => new Map(files.map((file) => [file.id, file]));

/** What visitors read with one photo or video, and the group it belongs to. */
function Words({ words: { value, limits }, groups, onChange }) {
  const list = useId();
  return (
    <div className="mt-3 space-y-2 border-t border-line pt-3">
      <label className="block text-sm font-semibold">Caption<input value={value.caption} maxLength={limits.caption} placeholder="New exercise books" onChange={(e) => onChange({ caption: e.target.value })} className={`${inputClass} font-normal`} /></label>
      <label className="block text-sm font-semibold">Group<input value={value.group} maxLength={limits.group} list={list} placeholder="Education" onChange={(e) => onChange({ group: e.target.value })} className={`${inputClass} font-normal`} /></label>
      <datalist id={list}>{groups.map((name) => <option key={name} value={name} />)}</datalist>
      <label className="block text-sm font-semibold">More about it<textarea rows={2} value={value.about} maxLength={limits.about} onChange={(e) => onChange({ about: e.target.value })} className={`${inputClass} font-normal`} /></label>
    </div>
  );
}

function Spot({ spot, file, filmFile, groups, onWords, onChange, onFilm, onAddress, onFrame, onMove, isFirst, isLast }) {
  const { value, whole, keep, label, film, frame } = spot;
  const filmProblem = film?.value && (filmFile ? filmFile.problem : "It is no longer in the library.");
  const problem = value && (file ? file.problem : "It is no longer in the library.");
  return (
    <li className="min-w-0 rounded-xl border border-line p-3">
      {film?.value ? <Thumb file={{ ...film.value, ...filmFile }} film className="rounded-lg" /> : value ? (
        // eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route
        <img src={mediaUrl(value.id, { w: 640, ratio: "4x3", v: file?.v })} alt={file?.alt ?? ""} loading="lazy" className="aspect-4/3 w-full rounded-lg bg-soft object-cover" />
      ) : <p className="grid aspect-4/3 w-full place-items-center rounded-lg border-2 border-dashed border-edge text-dim">No picture</p>}
      <p className="mt-2 font-semibold wrap-anywhere">{label}</p>
      {film?.value && <p className="mt-1 text-sm text-dim">{value ? "This video is shown. The picture is what people see before it plays." : "This video is shown. You can add a picture for people to see before it plays."}</p>}
      <MediaField kind="image" bare value={value && { ...value, ...file }} keep={keep && !film?.value && !film?.address?.value} problem={problem} onChange={onChange} />
      {film && <div className="mt-2"><MediaField kind="video" bare value={film.value && { ...film.value, ...filmFile }} problem={filmProblem} onChange={onFilm} /></div>}
      {film?.address && !film.value && (
        <details className="mt-2" open={Boolean(film.address.value) || !value || undefined}>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Or a video from YouTube, TikTok or Facebook</summary>
          <VideoLink value={film.address.value} onChange={onAddress} />
        </details>
      )}
      {frame && (value || film?.value || film?.address?.value) && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Size and position</summary>
          <FrameField value={frame.value} onChange={onFrame} ratio={frame.ratio} picture={film?.value || film?.address?.value ? null : { ...value, ...file }} film={film?.value && { ...film.value, ...filmFile }} address={film?.address?.value} />
        </details>
      )}
      {spot.words && <Words words={spot.words} groups={groups} onChange={onWords} />}
      {whole && (
        <p className="mt-2 flex gap-2">
          <button type="button" className={quietButton} disabled={isFirst} aria-label={`Move ${label} earlier`} onClick={() => onMove(-1)}>←</button>
          <button type="button" className={quietButton} disabled={isLast} aria-label={`Move ${label} later`} onClick={() => onMove(1)}>→</button>
        </p>
      )}
    </li>
  );
}

/** Every picture of one page, section by section. The draft saves by itself. */
export function PictureStudio({ page, files, shared, mayPublish }) {
  const [content, setContent] = useState(page.data.content);
  const [library, setLibrary] = useState(() => known(files));
  const newest = useRef(page.data.content);
  const [work, setWork] = useState(null);
  const { status, publishing, change, publish } = useAutosave({
    base: page.base,
    save: (data, base) => saveDraft({ id: page.id, data, base }),
    publish: () => publishNow({ id: page.id }),
  });

  function edit(update, chosen = []) {
    if (chosen.length) setLibrary((now) => new Map([...now, ...known(chosen)]));
    newest.current = update(newest.current);
    setContent(newest.current);
    change({ ...page.data, content: newest.current });
  }

  const places = picturePlaces(content);
  const groups = groupsOf(places.flatMap((s) => s.spots).flatMap((s) => (s.words ? [s.words.value] : []))).map((g) => g.name);
  const waiting = new Set(places.flatMap((s) => (s.hidden ? [] : s.spots)).flatMap((s) => [s.value, s.film?.value]).filter((f) => f && (!library.has(f.id) || library.get(f.id).problem)).map((f) => f.id)).size;
  const place = (section) => setWork({ section, start: { placed: section.block.props.look.placed, height: section.block.props.look.height }, draw: drawBlock(section.block, shared) });
  const placeOnNew = (index) => setWork({ index, start: { placed: [], height: "medium" }, draw: drawBlock({ type: "Free", props: { ...BLOCKS.Free.initial, id: "new" } }, shared) });
  function savePlaced(part, chosen) {
    const { section, index } = work;
    if (section) edit((now) => setPlaced(now, section, part), chosen);
    else if (part.placed.length) edit((now) => insertFree(now, index, `Free-${crypto.randomUUID()}`, part), chosen);
    setWork(null);
  }
  const insert = (index) => (
    <details className="rounded-xl border border-dashed border-edge px-4">
      <summary className="min-h-11 cursor-pointer py-3 font-semibold">Add photos or videos here</summary>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4 pb-4">
        <MediaField kind="image" words="Photos, as a gallery" value={null} onAdd={(pictures, chosen) => edit((now) => insertPictures(now, index, pictures, `Gallery-${crypto.randomUUID()}`), chosen)} />
        <MediaField kind="video" words="One video" value={null} onChange={(video, chosen) => edit((now) => insertFilm(now, index, video, `PictureOnly-${crypto.randomUUID()}`), [chosen])} />
        <div><p className="mb-1 text-sm font-semibold">A free space</p><button type="button" className={quietButton} onClick={() => placeOnNew(index)}>Put anything anywhere</button></div>
      </div>
    </details>
  );

  return (
    <div className="min-h-full">
      <div className="sticky top-0 z-[70] flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-panel px-4 py-3">
        <h1 className="mr-auto text-xl font-bold wrap-anywhere">Pictures: {page.title}</h1>
        <span role="status" className={`max-w-lg text-sm ${status.bad ? "font-semibold text-bad" : ""}`}>{status.text}</span>
        <a href={`/admin/pages/${page.id}/preview`} target="_blank" rel="noreferrer" className="adm-btn adm-btn-ghost">Preview</a>
        <a href={`/admin/pages/${page.id}/edit`} className="adm-btn adm-btn-ghost">Edit words</a>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load lets the browser warn about unsaved work */}
        <a href="/admin/pictures" className="adm-btn adm-btn-ghost">Leave</a>
        {mayPublish && <button type="button" className={buttonClass} disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</button>}
      </div>
      <div className="mx-auto max-w-6xl space-y-4 p-4 pb-16 md:p-8">
        <p>The sections are in the same order as on the page. You can also put a photo or video anywhere on a section, and drag it to the spot and size you want. Visitors see your changes after you press Publish.</p>
        {waiting > 0 && <p className="rounded-xl border-l-4 border-warn bg-warn-soft px-4 py-3">{waiting === 1 ? "1 picture or video is" : `${waiting} pictures or videos are`} not ready for visitors. Press “Finish it” on each one, or change or remove it. The page can be published after that.</p>}
        {insert(0)}
        {places.map((section, n) => {
          const last = section.spots.length - 1;
          const next = places[n + 1];
          return (
            <div key={section.id} className="space-y-4">
              <section className="adm-card" aria-label={section.heading || section.label}>
                <h2 className="text-lg font-bold wrap-anywhere">{section.heading || section.label}</h2>
                <p className="mb-3 flex flex-wrap gap-2 text-sm text-dim">{section.label}{section.hidden && <Badge>Hidden from visitors</Badge>}</p>
                {!section.spots.length && !section.more && <p className="text-dim">This section has words only.</p>}
                <ul className="grid gap-4 empty:hidden sm:grid-cols-2 lg:grid-cols-3">
                  {section.spots.map((spot, i) => (
                    <Spot key={spot.path.join()} spot={spot} file={spot.value && library.get(spot.value.id)} filmFile={spot.film?.value && library.get(spot.film.value.id)}
                      groups={groups} onWords={(part) => edit((now) => setWords(now, spot, part))}
                      onFrame={(value) => edit((now) => setFrame(now, spot, value))}
                      onAddress={(address) => edit((now) => setFilmAddress(now, spot, address))}
                      onFilm={(video, chosen) => edit((now) => setFilm(now, spot, video), chosen ? [chosen] : [])} isFirst={i === 0} isLast={i === last}
                      onChange={(picture, chosen) => edit((now) => setPicture(now, spot, picture), chosen ? [chosen] : [])} onMove={(by) => edit((now) => movePicture(now, spot, by))} />
                  ))}
                </ul>
                {section.block && (
                  <div className="mt-4 flex flex-wrap items-end gap-4">
                    <label className="block text-sm font-semibold">Width of this section<select value={section.block.props.look.width} onChange={(e) => edit((now) => setPlaced(now, section, { width: e.target.value }))} className={`${inputClass} font-normal`}>{Object.entries(WIDTHS_OF_SECTION).map(([key, words]) => <option key={key} value={key}>{words}</option>)}</select></label>
                    <button type="button" className={buttonClass} onClick={() => place(section)}>Place a photo or video anywhere on this section</button>
                  </div>
                )}
                {section.more?.room > 0 && <div className="mt-4 flex flex-wrap gap-2"><MediaField kind="video" words="Add a video to this section" value={null} onChange={(video, chosen) => edit((now) => addFilm(now, section.more, video), [chosen])} /><div><p className="mb-1 text-sm font-semibold">A video from YouTube, TikTok or Facebook</p><button type="button" className={quietButton} onClick={() => edit((now) => addAddress(now, section.more))}>Add by address</button></div><MediaField kind="image" words="Add pictures to this section" value={null} onAdd={(pictures, chosen) => edit((now) => addPictures(now, section.more, pictures), chosen)} /></div>}
              </section>
              {/* Not between the columns of one section. */}
              {(!next || next.index !== null) && insert(next ? next.index : content.length)}
            </div>
          );
        })}
      </div>
      <FreeDialog work={work} onSave={savePlaced} onClose={() => setWork(null)} />
    </div>
  );
}
