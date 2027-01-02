"use client";

import { useRef, useState } from "react";
import { describeMedia } from "@/app/admin/(panel)/media/actions";
import { CONSENT_CHOICES, mediaUrl } from "@/lib/media/rules";
import { buttonClass, inputClass, quietButton } from "./styles";
import { PhotoEdit } from "./photo-edit";
import { PhotoLink } from "./photo-link";
import { Thumb } from "./thumb";
import { PICTURES, sendFile, VIDEOS } from "./upload";

const ACCEPTS = { image: PICTURES, video: VIDEOS, file: "application/pdf" };

const forPage = ({ problem: _problem, refused: _refused, film: _film, ...file }) => file;

/** Descriptions and consent, without which visitors cannot see a picture. */
function About({ files: given, onDone }) {
  const [files, setFiles] = useState(given);
  const onEdited = (old, saved) => setFiles((now) => now.map((file) => (file === old ? { ...file, ...saved } : file)));
  const [words, setWords] = useState(() => files.map((file) => file.alt));
  const [consent, setConsent] = useState("UNCONFIRMED");
  const [state, setState] = useState({});

  async function save() {
    setState({ busy: true });
    const result = await describeMedia({ items: files.map((file, i) => ({ id: file.id, alt: words[i] })), consent })
      .catch(() => ({ ok: false, message: "Not saved. Check your connection and try again." }));
    if (result.ok) onDone(result.files); else setState({ message: result.message });
  }

  return (
    <div className="space-y-4">
      <p>Visitors see a picture or video only after it has a description and a decision about consent.</p>
      <ul className="max-h-[45vh] space-y-3 overflow-y-auto pr-1">
        {files.map((file, i) => (
          <li key={file.id} className="flex flex-wrap items-start gap-3">
            <div className="w-32 space-y-2"><Thumb file={file} className="rounded-lg" />{!file.film && !file.linked && <PhotoEdit file={file} label="Edit" onSaved={(saved) => onEdited(file, saved)} />}</div>
            <label className="grow basis-60 text-sm font-semibold">What does it show? Do not name children.
              <textarea rows={2} maxLength={250} value={words[i]} placeholder="Women at a savings group meeting under a tree" onChange={(e) => setWords(words.with(i, e.target.value))} className={`${inputClass} font-normal`} />
            </label>
          </li>
        ))}
      </ul>
      <label className="block font-semibold">{files.length > 1 ? "Consent of the people in all of these" : "Consent of the people shown"}
        <span className="block text-sm font-normal text-dim">For a child, a parent or guardian must have agreed, and CEVA must keep the record.</span>
        <select value={consent} onChange={(e) => setConsent(e.target.value)} className={`${inputClass} font-normal`}>
          {Object.entries(CONSENT_CHOICES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <p role="status" className="font-semibold text-bad empty:hidden">{state.message}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={state.busy} onClick={save}>{state.busy ? "Saving…" : "Save and use"}</button>
        <button type="button" className={quietButton} disabled={state.busy} onClick={() => onDone(files)}>Use now, finish later</button>
      </div>
    </div>
  );
}

/**
 * Uploads a picture, video or PDF from this device, or chooses one from the media library, without leaving the page.
 * `onChange` gets the file for the page and, for a picture, all that is known about it.
 * With `onAdd` it takes several pictures at once and gives a list to `onAdd` instead.
 * `bare` leaves out the small picture. `keep` hides the button that removes. `problem` says why visitors cannot see the current one.
 */
export function MediaField({ kind, label, value, onChange, onAdd, keep, problem, words, bare }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const used = useRef(false);
  const [files, setFiles] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [about, setAbout] = useState(null);
  const [ticked, setTicked] = useState([]);
  const isFile = kind === "file";
  const isFilm = kind === "video";
  const what = isFile ? "a PDF" : isFilm ? "a video" : onAdd ? "pictures" : "a picture";

  async function search(q = "") {
    setMessage("");
    try {
      const response = await fetch(`/api/media?${new URLSearchParams({ kind, q })}`);
      const body = await response.json();
      if (response.ok) setFiles(body); else setMessage(body.message);
    } catch {
      setMessage("The library could not be loaded. Check your connection and try again.");
    }
  }

  function open(first = null) {
    setAbout(first);
    setTicked([]);
    setMessage("");
    dialog.current.showModal();
    if (!first) search();
  }

  /** A new file that was not finished is kept, but it is not on the page. Staff must hear that. */
  function closed() {
    if (about && !used.current && !value) setMessage(`This ${isFilm ? "video" : "picture"} is in the library, but not here yet. Press “From the library”, choose it, and press “Save and use”.`);
    used.current = false;
  }

  function finish(chosen) {
    used.current = true;
    setMessage("");
    if (onAdd) onAdd(chosen.map(forPage), chosen); else onChange(forPage(chosen[0]), chosen[0]);
    dialog.current.close();
  }
  /** Pictures that visitors cannot see yet are finished first. */
  function choose(chosen) {
    if (isFile || !chosen.some((file) => file.problem)) return finish(chosen);
    setAbout(chosen);
    if (!dialog.current.open) dialog.current.showModal();
  }

  async function upload(list) {
    const picked = onAdd ? [...list] : [...list].slice(0, 1);
    if (!picked.length) return;
    const done = [], failed = [];
    for (const [i, file] of picked.entries()) {
      setBusy(picked.length > 1 ? `Uploading ${i + 1} of ${picked.length}…` : "Uploading…");
      const result = await sendFile(file, null, (part) => setBusy(part < 1 ? `Uploading, ${Math.round(part * 100)}%` : "Checking the file…"));
      if (result.file) done.push(result.file); else failed.push(`${file.name}: ${result.problem}`);
    }
    if (input.current) input.current.value = "";
    setBusy("");
    setMessage(failed.join(" "));
    if (done.length) choose(done);
  }

  const tick = (file) => setTicked((now) => (now.some((t) => t.id === file.id) ? now.filter((t) => t.id !== file.id) : [...now, file]));

  return (
    <div className="text-base text-ink">
      {label && <p className="mb-1 text-sm font-semibold">{label}</p>}
      {value && isFilm && !bare && <div className="mb-2 max-w-56"><Thumb file={value} film className="rounded" /></div>}
      {/* eslint-disable-next-line @next/next/no-img-element -- private file, served by our own route */}
      {value && kind === "image" && !bare && <img src={mediaUrl(value.id, { w: 320, v: value.v })} alt={value.alt} className="mb-2 max-h-40 rounded" />}
      {value && isFile && <p className="mb-2 break-words">{value.filename}</p>}
      {value && problem && <p className="mb-2 text-sm text-warn">Visitors cannot see this {isFilm ? "video" : "picture"}. {problem}</p>}
      <input ref={input} type="file" hidden multiple={Boolean(onAdd)} accept={ACCEPTS[kind]} onChange={(e) => upload(e.target.files)} />
      {words && <p className="mb-1 text-sm font-semibold">{words}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={quietButton} disabled={Boolean(busy)} onClick={() => input.current.click()}>{busy || (value ? "Upload another" : `Upload ${what}`)}</button>
        <button type="button" className={quietButton} disabled={Boolean(busy)} onClick={() => open()}>From the library</button>
        {value && kind === "image" && !value.linked && <PhotoEdit file={value} onSaved={(file) => onChange(forPage(file), file)} />}
        {value && !keep && <button type="button" className={quietButton} onClick={() => onChange(null)}>Remove</button>}
        {value && problem && <button type="button" className={quietButton} onClick={() => open([{ ...value, problem, film: isFilm }])}>Finish it</button>}
      </div>
      <p role="status" className="mt-2 text-sm font-semibold text-bad empty:hidden">{message}</p>
      <dialog ref={dialog} onClose={closed} aria-label={`Choose ${what}`} className="m-auto w-[min(56rem,94vw)] rounded-2xl bg-panel p-5 text-ink backdrop:bg-black/60">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{about ? (isFilm ? "About the video" : "About the picture") : `Choose ${what}`}</h2>
          <button type="button" className={quietButton} onClick={() => dialog.current.close()}>Close</button>
        </div>
        {about ? <About key={about.map((file) => file.id).join()} files={about} onDone={finish} /> : (
          <>
            <div className="mb-4 flex flex-wrap items-end gap-3">
              <button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={() => input.current.click()}>{busy || "Upload from this device"}</button>
              <label className="grow basis-52 text-sm font-semibold">Or search the library
                <input type="search" className={`${inputClass} font-normal`} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(e.currentTarget.value); } }} onChange={(e) => { if (!e.target.value) search(); }} />
              </label>
            </div>
            {kind === "image" && <PhotoLink onAdded={(file) => choose([file])} />}
            {isFilm && <p className="mb-3 text-sm text-dim">MP4 or MOV, up to 60 MB. Short videos of 10 to 20 seconds open fastest on a phone. For a video that is already on YouTube, TikTok or Facebook, close this window and paste its address in the address box.</p>}
            <p role="status" className="empty:hidden">{message || (!files ? "Loading…" : files.length ? "" : "Nothing found. Upload a file, or search for something else.")}</p>
            <ul className="grid max-h-[52vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-4">
              {(files ?? []).map((file) => {
                const on = ticked.some((t) => t.id === file.id);
                return (
                  <li key={file.id}>
                    <button type="button" disabled={file.refused || Boolean(busy)} aria-pressed={onAdd ? on : undefined} onClick={() => (onAdd ? tick(file) : choose([file]))} className="w-full cursor-pointer overflow-hidden rounded-lg border-2 border-line p-1 text-left hover:border-brand disabled:cursor-default disabled:opacity-60 aria-pressed:border-brand aria-pressed:bg-brand-soft">
                      {!isFile && <Thumb file={file} className="rounded" />}
                      <span className="block truncate text-sm" title={file.filename}>{on && "✓ "}{file.alt || file.filename}</span>
                      {file.problem && <span className="block text-sm text-warn">Private. {file.problem}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
            {onAdd && <button type="button" className={`${buttonClass} mt-4`} disabled={!ticked.length} onClick={() => choose(ticked)}>{ticked.length ? `Add ${ticked.length} ${ticked.length === 1 ? "picture" : "pictures"}` : "Tick pictures to add"}</button>}
          </>
        )}
      </dialog>
    </div>
  );
}
