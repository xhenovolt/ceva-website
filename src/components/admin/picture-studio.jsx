"use client";

import { useRef, useState } from "react";
import { publishNow, saveDraft } from "@/app/admin/(panel)/pages/actions";
import { addPictures, insertPictures, movePicture, picturePlaces, setPicture } from "@/lib/blocks/pictures";
import { mediaUrl } from "@/lib/media/rules";
import { buttonClass, quietButton } from "./styles";
import { MediaField } from "./media-field";
import { Badge } from "./ui";
import { useAutosave } from "./use-autosave";

const known = (files) => new Map(files.map((file) => [file.id, file]));

function Spot({ spot, file, onChange, onMove, isFirst, isLast }) {
  const { value, whole, keep, label } = spot;
  const problem = value && (file ? file.problem : "It is no longer in the library.");
  return (
    <li className="min-w-0 rounded-xl border border-line p-3">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route
        <img src={mediaUrl(value.id, { w: 640, ratio: "4x3", v: file?.v })} alt={file?.alt ?? ""} loading="lazy" className="aspect-4/3 w-full rounded-lg bg-soft object-cover" />
      ) : <p className="grid aspect-4/3 w-full place-items-center rounded-lg border-2 border-dashed border-edge text-dim">No picture</p>}
      <p className="mt-2 font-semibold wrap-anywhere">{label}</p>
      <MediaField kind="image" bare value={value && { ...value, ...file }} keep={keep} problem={problem} onChange={onChange} />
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
export function PictureStudio({ page, files, mayPublish }) {
  const [content, setContent] = useState(page.data.content);
  const [library, setLibrary] = useState(() => known(files));
  const newest = useRef(page.data.content);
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
  const waiting = new Set(places.flatMap((s) => (s.hidden ? [] : s.spots)).filter((s) => s.value && (!library.has(s.value.id) || library.get(s.value.id).problem)).map((s) => s.value.id)).size;
  const insert = (index) => (
    <MediaField kind="image" words="+ Add pictures here" value={null} onAdd={(pictures, chosen) => edit((now) => insertPictures(now, index, pictures, `Gallery-${crypto.randomUUID()}`), chosen)} />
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
        <p>The sections are in the same order as on the page. Visitors see your changes after you press Publish.</p>
        {waiting > 0 && <p className="rounded-xl border-l-4 border-warn bg-warn-soft px-4 py-3">{waiting === 1 ? "1 picture is" : `${waiting} pictures are`} not ready for visitors. Press “Finish it” on each one, or change or remove it. The page can be published after that.</p>}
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
                    <Spot key={spot.path.join()} spot={spot} file={spot.value && library.get(spot.value.id)} isFirst={i === 0} isLast={i === last}
                      onChange={(picture, chosen) => edit((now) => setPicture(now, spot, picture), chosen ? [chosen] : [])} onMove={(by) => edit((now) => movePicture(now, spot, by))} />
                  ))}
                </ul>
                {section.more?.room > 0 && <div className="mt-4"><MediaField kind="image" words="Add pictures to this section" value={null} onAdd={(pictures, chosen) => edit((now) => addPictures(now, section.more, pictures), chosen)} /></div>}
              </section>
              {/* Not between the columns of one section. */}
              {(!next || next.index !== null) && insert(next ? next.index : content.length)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
