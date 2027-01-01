"use client";

import "./photo.css";
import { useEffect, useRef, useState } from "react";
import { makeCanvas, openPhoto, toFile, within } from "@/lib/media/canvas";
import { buttonClass, quietButton } from "../styles";
import { cropped, frameFor, isToned, repaired, shapeOf, toned, withBackdrop } from "./jobs";
import { BackgroundPanel, CropPanel, LightPanel, RepairPanel, SizePanel, WordsPanel } from "./panels";
import { PhotoStage } from "./stage";

const TOOLS = {
  light: ["Light and colour", LightPanel, "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"],
  crop: ["Crop and turn", CropPanel, "M6 2v16h16M2 6h16v16"],
  background: ["Background", BackgroundPanel, "M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM6 21c0-4 2.5-6 6-6s6 2 6 6M3 8V3h5M16 3h5v5"],
  size: ["Size and room", SizePanel, "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"],
  repair: ["Remove or hide", RepairPanel, "m4 20 9-9M14 4l6 6-5 5-6-6ZM4 20h7"],
  words: ["Words and shapes", WordsPanel, "M5 6V4h14v2M12 4v16M9 20h6"],
};
const KEEP = 10;

/** How a tool starts. */
function start(tool, photo) {
  const size = Math.round(Math.max(photo.width, photo.height) / 30);
  if (tool === "crop") return { crop: frameFor(photo, null) };
  if (tool === "repair") return { job: "heal", size, strokes: makeCanvas(photo.width, photo.height) };
  if (tool === "background") return { size, how: { kind: "clear", colour: "#1060b0", amount: 45 } };
  if (tool === "words") return { marks: [], picked: null, pen: null };
  return {};
}

/** Takes the things on the photo and makes them part of it. */
const printed = (photo, group) => makeCanvas(photo.width, photo.height, (c) => {
  const at = group.getAbsoluteTransform().decompose();
  c.drawImage(photo, 0, 0);
  c.drawImage(group.toCanvas({ x: at.x, y: at.y, width: photo.width * at.scaleX, height: photo.height * at.scaleY, pixelRatio: 1 / at.scaleX }), 0, 0, photo.width, photo.height);
});

const isCropped = ({ crop, angle }, photo) => Boolean(angle) || crop.width < photo.width - 1 || crop.height < photo.height - 1;
/** Whether the current tool holds something that is not part of the photo yet. */
const pending = (tool, draft, photo) => ({ light: () => isToned(draft.settings), crop: () => isCropped(draft, photo), background: () => Boolean(draft.matte), words: () => draft.marks.length > 0 })[tool]?.() ?? false;

export default function PhotoEditor({ file, onSaved, onClose }) {
  const dialog = useRef(null), group = useRef(null), alive = useRef(true);
  const [opened, setOpened] = useState(null);
  const [steps, setSteps] = useState({ list: [], at: -1 });
  const [tool, setTool] = useState("light");
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState("Opening the photo…");
  const [problem, setProblem] = useState("");
  const [before, setBefore] = useState(false);
  const [hand, setHand] = useState(false);
  const [asking, setAsking] = useState("");
  const photo = steps.list[steps.at];
  const dirty = steps.at > 0 || (photo && pending(tool, draft, photo));
  const change = (part) => setDraft((now) => ({ ...now, ...part }));

  useEffect(() => {
    alive.current = true;
    dialog.current.showModal();
    openPhoto(`/api/media/${file.id}/edit`).then((found) => {
      if (!alive.current) return;
      setOpened(found);
      setSteps({ list: [found.canvas], at: 0 });
      setBusy("");
    }).catch((error) => { if (alive.current) { setProblem(error.message); setBusy(""); } });
    return () => { alive.current = false; };
  }, [file.id]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /** Runs something slow, and says so. The page draws the message first. */
  async function run(job, words = "Working…") {
    if (busy) return null;
    setProblem("");
    setBusy(words);
    await new Promise((resolve) => setTimeout(resolve, 30));
    try { return await job((say) => alive.current && setBusy(say)); } catch (error) { if (alive.current) setProblem(error?.message || "This did not work. Please try again."); return null; } finally { if (alive.current) setBusy(""); }
  }
  function push(canvas, nextTool = tool) {
    setSteps(({ list, at }) => { const kept = [...list.slice(0, at + 1), canvas]; if (kept.length > KEEP) kept.splice(1, kept.length - KEEP); return { list: kept, at: kept.length - 1 }; });
    setDraft(start(nextTool, canvas));
  }
  /** Makes what the current tool holds part of the photo. */
  async function settle() {
    if (!pending(tool, draft, photo)) return photo;
    if (tool === "light") return toned(photo, draft.settings);
    if (tool === "crop") return cropped(photo, draft);
    if (tool === "background") return withBackdrop(photo, draft.matte, draft.how);
    return printed(photo, group.current);
  }
  const apply = () => run(async () => push(await settle()));
  const step = (job) => run(async () => push(await job()));
  const pick = (next) => next !== tool && run(async () => {
    const done = await settle();
    setHand(false);
    setBefore(false);
    setTool(next);
    if (done === photo) setDraft(start(next, photo)); else push(done, next);
  });
  const go = (at) => { setSteps((now) => ({ ...now, at })); setDraft(start(tool, steps.list[at])); setProblem(""); };

  // A smaller copy shows the sliders at once. The full photo follows when the tool is left.
  const { settings, matte, how, round } = draft;
  const wanted = photo && ((tool === "light" && isToned(settings)) || (tool === "background" && matte));
  useEffect(() => {
    if (!wanted) return;
    let off = false;
    const timer = setTimeout(async () => {
      const small = within(photo, 1000);
      const preview = await (settings ? toned(small, settings) : withBackdrop(small, within(matte, 1000), how)).catch(() => null);
      if (!off && preview) setDraft((now) => (now.settings === settings && now.matte === matte && now.how === how && now.round === round ? { ...now, preview } : now));
    }, 40);
    return () => { off = true; clearTimeout(timer); };
  }, [wanted, photo, settings, matte, how, round]);

  async function mend() {
    const done = await run(() => repaired(photo, draft.strokes, draft.job), "Repairing…");
    if (done) { push(done); change({ job: draft.job, size: draft.size }); } else draft.strokes.getContext("2d").clearRect(0, 0, photo.width, photo.height);
  }

  const save = (as) => run(async () => {
    const body = new FormData();
    body.set("file", await toFile(await settle()), "photo");
    body.set("as", as);
    await send("POST", body);
  }, "Saving…");
  async function send(method, body) {
    const response = await fetch(`/api/media/${file.id}/edit`, { method, body }).catch(() => null);
    const answer = await response?.json().catch(() => null);
    if (!response?.ok || !answer) throw new Error(answer?.message ?? "Not saved. Check your connection and try again.");
    onSaved(answer);
    onClose();
  }
  const close = () => { if (busy === "Saving…") return; if (dirty) setAsking("close"); else onClose(); };

  function onKeyDown(event) {
    // The page editor behind this window has shortcuts of its own.
    event.stopPropagation();
    const typing = event.target.matches("textarea, select, input:not([type=range])");
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !typing) { event.preventDefault(); const at = steps.at + (event.shiftKey ? 1 : -1); if (!busy && steps.list[at]) go(at); return; }
    if (tool !== "words" || typing || event.target.type === "range" || !draft.picked) return;
    if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); change({ marks: draft.marks.filter((m) => m.id !== draft.picked), picked: null }); return; }
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!by) return;
    event.preventDefault();
    const far = (Math.max(photo.width, photo.height) / 400) * (event.shiftKey ? 10 : 1);
    change({ marks: draft.marks.map((m) => (m.id === draft.picked ? { ...m, x: m.x + by[0] * far, y: m.y + by[1] * far } : m)) });
  }

  const Panel = TOOLS[tool][1];
  const first = steps.list[0];
  const brush = tool === "repair" ? { canvas: draft.strokes, size: draft.size, colour: "#ff2d55", onStroke: mend }
    : tool === "background" && matte && draft.painting ? { canvas: matte, size: draft.size, colour: "#000000", erase: draft.painting === "away", show: false, onStroke: () => setDraft((now) => ({ ...now, round: (now.round ?? 0) + 1 })) } : null;
  return (
    <dialog ref={dialog} className="pe" aria-label={`Edit photo: ${file.filename ?? file.alt ?? ""}`} onCancel={(e) => { e.preventDefault(); close(); }} onClose={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
      <div className="pe-bar">
        <h2>Edit photo</h2>
        {photo && (
          <>
            <button type="button" className={quietButton} disabled={Boolean(busy) || steps.at < 1} onClick={() => go(steps.at - 1)}>Undo</button>
            <button type="button" className={quietButton} disabled={Boolean(busy) || steps.at >= steps.list.length - 1} onClick={() => go(steps.at + 1)}>Redo</button>
            <button type="button" className={quietButton} aria-pressed={before} disabled={!dirty} onClick={() => setBefore(!before)}>Before</button>
          </>
        )}
        <button type="button" className={quietButton} disabled={busy === "Saving…"} onClick={close}>Close</button>
        {photo && <button type="button" className={buttonClass} disabled={Boolean(busy) || (!dirty && !opened.edited)} onClick={() => setAsking("save")}>Save</button>}
      </div>
      <div className="pe-main">
        {busy && <p role="status" className="pe-busy">{busy}</p>}
        {photo && (before ? <PhotoStage key="before" shown={first} width={first.width} height={first.height} label="The photo before your changes" /> : (
          <PhotoStage
            key={`${photo.width}x${photo.height}`} shown={(wanted && draft.preview) || photo} width={photo.width} height={photo.height} label={`The photo as it will be. ${file.alt ?? ""}`}
            angle={tool === "crop" ? draft.angle : 0} crop={tool === "crop" ? draft.crop : null} ratio={tool === "crop" ? shapeOf(draft.shape ?? "free", photo) : null} onCrop={(crop) => change({ crop })}
            marks={tool === "words" ? draft.marks : null} picked={draft.picked} onPick={(picked) => change({ picked })} onMark={(id, part) => setDraft((now) => ({ ...now, marks: now.marks.map((m) => (m.id === id ? { ...m, ...part } : m)) }))}
            pen={tool === "words" ? draft.pen : null} onPen={(points) => setDraft((now) => ({ ...now, marks: [...now.marks, { id: `m${crypto.randomUUID().slice(0, 8)}`, type: "pen", x: 0, y: 0, points, ...now.pen }] }))}
            brush={busy ? null : brush} hand={hand} marksRef={group}
          />
        ))}
      </div>
      <div className="pe-tools" role="group" aria-label="Tools">
        {Object.entries(TOOLS).map(([key, [words, , path]]) => (
          <button key={key} type="button" aria-pressed={tool === key && !asking} disabled={!photo || Boolean(busy)} onClick={() => { setAsking(""); pick(key); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>{words}</button>
        ))}
      </div>
      <div className="pe-panel">
        {problem && <p role="alert" className="font-semibold text-bad">{problem}</p>}
        {asking === "close" && (
          <>
            <p className="font-semibold">Close without saving? Your changes to this photo will be lost.</p>
            <div className="pe-row"><button type="button" className={buttonClass} onClick={() => setAsking("")}>Keep editing</button><button type="button" className={quietButton} onClick={onClose}>Close, do not save</button></div>
          </>
        )}
        {asking === "save" && (
          <>
            <h3 className="text-lg font-bold">Save the photo</h3>
            {dirty && opened.mayReplace && <div><button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={() => save("same")}>Change it everywhere</button><p className="mt-1 text-sm text-dim">Every page that shows this photo shows the new one at once. The original is kept.</p></div>}
            {dirty && <div><button type="button" className={opened.mayReplace ? quietButton : buttonClass} disabled={Boolean(busy)} onClick={() => save("new")}>Save as a new photo</button><p className="mt-1 text-sm text-dim">The old photo stays as it is. {opened.mayReplace ? "The description and consent are copied." : "An Editor still has to confirm consent before visitors see it."}</p></div>}
            {opened.edited && opened.mayReplace && <div><button type="button" className={quietButton} disabled={Boolean(busy)} onClick={() => run(() => send("DELETE"), "Saving…")}>Back to the original</button><p className="mt-1 text-sm text-dim">Brings back the photo as it was first uploaded, everywhere it is used.</p></div>}
            <button type="button" className={quietButton} onClick={() => setAsking("")}>Keep editing</button>
          </>
        )}
        {photo && !asking && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-auto text-lg font-bold">{TOOLS[tool][0]}</h3>
              {(tool === "repair" || tool === "words" || (tool === "background" && matte && draft.painting)) && <button type="button" className={quietButton} aria-pressed={hand} onClick={() => setHand(!hand)}>Move photo</button>}
              {pending(tool, draft, photo) && <><button type="button" className={quietButton} disabled={Boolean(busy)} onClick={() => setDraft(start(tool, photo))}>Cancel</button><button type="button" className={buttonClass} disabled={Boolean(busy)} onClick={apply}>Apply</button></>}
            </div>
            <fieldset disabled={Boolean(busy)} className="space-y-3"><Panel key={steps.at} photo={photo} draft={draft} change={change} step={step} run={run} /></fieldset>
          </>
        )}
      </div>
    </dialog>
  );
}
