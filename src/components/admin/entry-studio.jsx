"use client";

import { useRef, useState } from "react";
import { publishEntry, saveEntryDraft } from "@/app/admin/(panel)/entries/actions";
import { COLLECTIONS, filesOf } from "@/lib/collections";
import { EntryPreview } from "./entry-preview";
import { buttonClass, inputClass, quietButton } from "./styles";
import { MediaField } from "./media-field";
import { FreeDialog } from "./free-window";
import { PicturesField } from "./pictures-field";
import { RichTextBox } from "./rich-text-box";
import { VideoLink } from "./video-link";
import { useAutosave } from "./use-autosave";

function Control({ id, f, value, onChange, describedBy }) {
  const box = { id, value, "aria-describedby": describedBy, className: inputClass, suppressHydrationWarning: true, onChange: (e) => onChange(e.target.value) };
  if (f.video) return <VideoLink id={id} value={value} onChange={onChange} describedBy={describedBy} />;
  switch (f.kind) {
    case "richText": return <RichTextBox id={id} label={f.label} describedBy={describedBy} value={value} onChange={onChange} />;
    case "longText": return <textarea {...box} rows={3} maxLength={f.max} />;
    case "when": return <input {...box} type={f.time ? "datetime-local" : "date"} />;
    case "choice": return <select {...box}>{Object.entries(f.options).map(([key, words]) => <option key={key} value={key}>{words}</option>)}</select>;
    default: return <input {...box} maxLength={f.max} />;
  }
}

/** Writes one entry. The draft saves by itself, and visitors see nothing until it is published. */
export function EntryStudio({ entry, mayPublish }) {
  const { label, fields, nameLabel = "Title" } = COLLECTIONS[entry.type];
  const [draft, setDraft] = useState({ title: entry.title, data: entry.data });
  const { status, publishing, change, publish } = useAutosave({
    base: entry.base,
    save: (latest, base) => saveEntryDraft({ id: entry.id, base, ...latest }),
    publish: () => publishEntry({ id: entry.id }),
  });
  // The text box reports changes on its own time, so each one builds on the newest copy.
  const newest = useRef(draft);
  function edit(update) {
    newest.current = update(newest.current);
    setDraft(newest.current);
    change(newest.current);
  }
  const [work, setWork] = useState(null);
  const mapOf = (data) => new Map(filesOf(data).map((m) => [m.id, m]));
  const placeHere = () => setWork({ start: { placed: draft.data.placed }, draw: ({ placed }) => <EntryPreview type={entry.type} title={draft.title || "No title"} data={{ ...draft.data, placed }} media={mapOf({ ...draft.data, placed })} /> });
  const link = "adm-btn adm-btn-ghost";
  return (
    <div className="min-h-full">
      <div className="sticky top-0 z-[70] flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-panel px-4 py-3">
        <h1 className="mr-auto text-xl font-bold wrap-anywhere">{draft.title || "No title"}</h1>
        <span role="status" className={`max-w-lg text-sm ${status.bad ? "font-semibold text-bad" : ""}`}>{status.text}</span>
        <a href={`/admin/entries/${entry.id}`} className={link}>Settings and history</a>
        <a href={`/admin/entries?type=${entry.type}`} className={link}>Leave</a>
        {mayPublish && <button type="button" className={buttonClass} disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</button>}
      </div>
      <div className="mx-auto grid max-w-7xl gap-10 p-4 pb-16 md:p-8 lg:grid-cols-2">
        <section aria-label={label} className="adm-card min-w-0 space-y-5">
          <label className="block font-semibold">{nameLabel}
            <input suppressHydrationWarning value={draft.title} maxLength={140} onChange={(e) => edit((now) => ({ ...now, title: e.target.value }))} className={`${inputClass} font-normal`} />
          </label>
          {Object.entries(fields).map(([name, f]) => {
            const set = (value) => edit((now) => ({ ...now, data: { ...now.data, [name]: value } }));
            const help = f.help && <p id={`${name}-help`} className="text-sm text-dim">{f.help}</p>;
            if (f.byHand) return <div key={name} className="space-y-1"><p className="font-semibold">{f.label}</p><p className="text-sm text-dim">Drag photos, videos and words to any spot beside or around the text.</p><button type="button" className={quietButton} onClick={placeHere}>Place photos and videos{draft.data.placed.length > 0 && ` (${draft.data.placed.length} now)`}</button></div>;
            if (f.kind === "list") return <PicturesField key={name} f={f} value={draft.data[name]} onChange={set} />;
            if (f.kind === "image" || f.kind === "video" || f.kind === "file") return <div key={name}><MediaField kind={f.kind} label={f.required && !f.orVideo ? `${f.label} (needed)` : f.label} value={draft.data[name]} onChange={set} />{help}</div>;
            const Label = f.kind === "richText" ? "p" : "label";
            return (
              <div key={name}>
                <Label htmlFor={f.kind === "richText" ? undefined : name} className="font-semibold">{f.label}{f.required && <span className="font-normal">{f.orVideo ? " (this or a video)" : " (needed)"}</span>}</Label>
                {help}
                <Control id={name} f={f} value={draft.data[name]} onChange={set} describedBy={f.help && `${name}-help`} />
              </div>
            );
          })}
        </section>
        <section aria-label="Preview" onClickCapture={(event) => { if (event.target.closest("a")) event.preventDefault(); }} className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <h2 className="mb-2 text-sm font-semibold">Preview</h2>
          <div className="overflow-y-auto rounded-2xl border border-line lg:max-h-[calc(100vh-10rem)]"><EntryPreview type={entry.type} title={draft.title || "No title"} data={draft.data} media={mapOf(draft.data)} /></div>
        </section>
      </div>
      <FreeDialog work={work} onClose={() => setWork(null)} onSave={({ placed }) => { edit((now) => ({ ...now, data: { ...now.data, placed } })); setWork(null); }} />
    </div>
  );
}
