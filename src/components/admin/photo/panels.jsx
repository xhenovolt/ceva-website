"use client";

import { useEffect, useRef, useState } from "react";
import { makeCanvas, MAX_SIDE, pixels, within, findSubject } from "@/lib/media/canvas";
import { BACKDROPS, LOOKS, NO_TONES, suggest, TONES, tune } from "@/lib/media/retouch";
import { buttonClass, inputClass, quietButton } from "../styles";
import { frameFor, mirrored, roomier, SHAPES, shapeOf, sized, trimmed, turned } from "./jobs";

export function Slide({ label, min, max, step = 1, value, onChange, shown = value }) {
  return <label className="pe-slide"><span>{shown}</span>{label}<input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
const Colour = ({ label, value, onChange }) => <label className="pe-colour"><input type="color" value={value} onChange={(e) => onChange(e.target.value)} />{label}</label>;
function Choices({ label, options, value, onChange }) {
  return <div className="pe-row" role="group" aria-label={label}>{options.map(([key, words]) => <button key={key} type="button" className={quietButton} aria-pressed={value === key} onClick={() => onChange(key)}>{words}</button>)}</div>;
}

function Look({ small, settings, label, on, onPick }) {
  const canvas = useRef(null);
  useEffect(() => { const { data, width, height } = tune(pixels(small), settings), c = canvas.current; c.width = width; c.height = height; c.getContext("2d").putImageData(new ImageData(data, width, height), 0, 0); }, [small, settings]);
  return <button type="button" aria-pressed={on} onClick={onPick}><canvas ref={canvas} aria-hidden="true" />{label}</button>;
}

export function LightPanel({ photo, draft, change }) {
  const [small] = useState(() => within(photo, 110));
  const settings = draft.settings ?? NO_TONES;
  const same = (a) => JSON.stringify({ ...NO_TONES, ...a }) === JSON.stringify(settings);
  return (
    <>
      <div className="pe-row">
        <button type="button" className={buttonClass} onClick={() => change({ settings: suggest(pixels(within(photo, 400))) })}>Improve it for me</button>
        <button type="button" className={quietButton} disabled={same(NO_TONES)} onClick={() => change({ settings: NO_TONES })}>Back to none</button>
      </div>
      <div className="pe-looks" role="group" aria-label="Ready-made looks">
        {Object.entries(LOOKS).map(([key, [label, look]]) => <Look key={key} small={small} settings={look} label={label} on={same(look)} onPick={() => change({ settings: { ...NO_TONES, ...look } })} />)}
      </div>
      {Object.entries(TONES).map(([name, [label, min, max]]) => <Slide key={name} label={label} min={min} max={max} value={settings[name]} onChange={(n) => change({ settings: { ...settings, [name]: n } })} />)}
    </>
  );
}

export function CropPanel({ photo, draft, change, step }) {
  return (
    <>
      <p className="text-sm text-dim">Drag the frame or its corners. Everything outside it is cut off.</p>
      <Choices label="Shape" options={Object.entries(SHAPES).map(([key, [words]]) => [key, words])} value={draft.shape ?? "free"} onChange={(shape) => change({ shape, crop: frameFor(photo, shapeOf(shape, photo)) })} />
      <Slide label="Straighten" min={-15} max={15} step={0.5} value={draft.angle ?? 0} shown={`${draft.angle ?? 0}°`} onChange={(angle) => change({ angle })} />
      <div className="pe-row">
        <button type="button" className={quietButton} onClick={() => step(() => turned(photo, -1))}>Turn left</button>
        <button type="button" className={quietButton} onClick={() => step(() => turned(photo, 1))}>Turn right</button>
        <button type="button" className={quietButton} onClick={() => step(() => mirrored(photo))}>Mirror</button>
        <button type="button" className={quietButton} onClick={() => step(() => mirrored(photo, true))}>Upside down</button>
      </div>
    </>
  );
}

export function SizePanel({ photo, draft, change, step }) {
  const long = Math.max(photo.width, photo.height), side = draft.side ?? long;
  const [fill, colour] = [draft.fill ?? "blur", draft.colour ?? "#ffffff"];
  const width = Math.round((photo.width * side) / long), height = Math.round((photo.height * side) / long);
  return (
    <>
      <h3 className="font-bold">Bigger or smaller</h3>
      <p className="text-sm text-dim">Now {photo.width} × {photo.height} dots. Up to {MAX_SIDE} on the long side. Making a photo bigger keeps it smooth, but it cannot bring back detail that the camera did not catch.</p>
      <Slide label="New size" min={100} max={MAX_SIDE} step={10} value={side} shown={`${width} × ${height}`} onChange={(n) => change({ side: n })} />
      <div className="pe-row">
        <button type="button" className={quietButton} disabled={long >= MAX_SIDE} onClick={() => step(() => sized(photo, long * 2))}>Twice as big</button>
        <button type="button" className={quietButton} disabled={long >= MAX_SIDE} onClick={() => step(() => sized(photo, MAX_SIDE))}>As big as possible</button>
        <button type="button" className={buttonClass} disabled={Math.abs(side - long) < 5} onClick={() => step(() => sized(photo, side))}>Use this size</button>
      </div>
      <h3 className="font-bold">Add room around it</h3>
      <p className="text-sm text-dim">Gives the photo another shape without cutting anyone off.</p>
      <Choices label="What fills the room" options={[["blur", "The photo, blurred"], ["colour", "One colour"], ["clear", "See-through"]]} value={fill} onChange={(f) => change({ fill: f })} />
      {fill === "colour" && <Colour label="Colour" value={colour} onChange={(c) => change({ colour: c })} />}
      <div className="pe-row">
        {["square", "wide", "photo", "tall", "phone", "banner"].map((key) => <button key={key} type="button" className={quietButton} onClick={() => step(() => roomier(photo, { ratio: shapeOf(key, photo), fill, colour }))}>{SHAPES[key][0]}</button>)}
        <button type="button" className={quietButton} onClick={() => step(() => roomier(photo, { margin: 5, fill, colour }))}>A border all round</button>
      </div>
    </>
  );
}

const BrushSize = ({ photo, draft, change }) => <Slide label="Brush size" min={4} max={Math.round(Math.max(photo.width, photo.height) / 4)} value={draft.size} onChange={(size) => change({ size })} />;

export function RepairPanel({ photo, draft, change }) {
  return (
    <>
      <Choices label="What the brush does" options={[["heal", "Remove"], ["hide", "Hide a face"]]} value={draft.job} onChange={(job) => change({ job })} />
      <p className="text-sm text-dim">{draft.job === "heal" ? "Paint over a spot, litter, a wire or a date. When you let go, it is filled with what is around it. Small pieces at a time work best." : "Paint over a face, a name tag or a number plate. When you let go, it is covered with squares that nobody can undo on the website."}</p>
      <BrushSize photo={photo} draft={draft} change={change} />
    </>
  );
}

export function BackgroundPanel({ photo, draft, change, step, run }) {
  const { matte, how } = draft;
  const find = () => run(async (say) => {
    const found = await findSubject(photo, (part) => say(part < 1 ? `Getting ready the first time, ${Math.round(part * 100)}%` : "Looking for the subject…"));
    change({ matte: found, round: 0 });
  }, "Getting ready…");
  const byHand = () => change({ matte: makeCanvas(photo.width, photo.height, (c, to) => { c.fillStyle = "#000000"; c.fillRect(0, 0, to.width, to.height); }), painting: "away", round: 0 });
  if (!matte) return (
    <>
      <p>Keeps the person or thing that stands out most, and takes the rest away. You can correct it with a brush afterwards.</p>
      <div className="pe-row">
        <button type="button" className={buttonClass} onClick={find}>Remove the background</button>
        <button type="button" className={quietButton} onClick={byHand}>I paint it myself</button>
      </div>
      <p className="text-sm text-dim">This happens on your own device. The photo is not sent to any other company. The first time needs about 20 MB of data, and after that it is quick.</p>
      <p><button type="button" className={quietButton} onClick={() => step(() => trimmed(photo))}>Cut off empty edges</button></p>
    </>
  );
  const set = (part) => change({ how: { ...how, ...part } });
  return (
    <>
      <Choices label="New background" options={Object.entries(BACKDROPS)} value={how.kind} onChange={(kind) => set({ kind })} />
      {how.kind === "colour" && <Colour label="Background colour" value={how.colour} onChange={(colour) => set({ colour })} />}
      {how.kind === "blur" && <Slide label="How blurred" min={5} max={100} value={how.amount} onChange={(amount) => set({ amount })} />}
      <h3 className="font-bold">Correct the edge</h3>
      <Choices label="Brush" options={[["", "No brush"], ["back", "Bring back"], ["away", "Take away"]]} value={draft.painting ?? ""} onChange={(painting) => change({ painting })} />
      {draft.painting && <BrushSize photo={photo} draft={draft} change={change} />}
      <button type="button" className={quietButton} onClick={() => change({ matte: null, preview: null, painting: "" })}>Start again</button>
    </>
  );
}

const FONTS = { "Segoe UI, Roboto, Arial, sans-serif": "Plain", "Georgia, 'Times New Roman', serif": "Classic", "Impact, 'Arial Black', sans-serif": "Heavy", "'Trebuchet MS', Verdana, sans-serif": "Friendly", "'Brush Script MT', 'Segoe Script', cursive": "Handwriting" };

export function WordsPanel({ photo, draft, change, run }) {
  const { marks, picked, pen } = draft, file = useRef(null);
  const mark = marks.find((m) => m.id === picked), long = Math.max(photo.width, photo.height);
  const add = (part) => { const id = `m${crypto.randomUUID().slice(0, 8)}`; change({ marks: [...marks, { id, x: photo.width * 0.3, y: photo.height * 0.35, colour: "#ffffff", thick: Math.round(long / 130), ...part }], picked: id, pen: null }); };
  const set = (part) => change({ marks: marks.map((m) => (m.id === picked ? { ...m, ...part } : m)) });
  async function picture(source) {
    const bitmap = await createImageBitmap(source).catch(() => null);
    if (!bitmap) throw new Error("This picture could not be read.");
    const image = within(makeCanvas(bitmap.width, bitmap.height, (c) => c.drawImage(bitmap, 0, 0)), 1600), width = photo.width * 0.25;
    add({ type: "picture", image, width, height: (width * image.height) / image.width });
  }
  const size = Math.round(long / 16);
  return (
    <>
      <div className="pe-row">
        <button type="button" className={buttonClass} onClick={() => add({ type: "text", text: "Your words", size, font: Object.keys(FONTS)[0], bold: true, align: "left", edge: "", backing: "" })}>Add words</button>
        <button type="button" className={quietButton} aria-pressed={Boolean(pen)} onClick={() => change({ pen: pen ? null : { colour: "#ffcc00", thick: Math.round(long / 130) }, picked: null })}>Draw</button>
        <button type="button" className={quietButton} onClick={() => add({ type: "arrow", points: [0, 0, photo.width * 0.25, 0], colour: "#ffcc00" })}>Arrow</button>
        <button type="button" className={quietButton} onClick={() => add({ type: "line", points: [0, 0, photo.width * 0.25, 0] })}>Line</button>
        <button type="button" className={quietButton} onClick={() => add({ type: "box", width: photo.width * 0.3, height: photo.height * 0.2 })}>Box</button>
        <button type="button" className={quietButton} onClick={() => add({ type: "circle", width: long * 0.2, height: long * 0.2 })}>Circle</button>
        <button type="button" className={quietButton} onClick={() => file.current.click()}>Picture or logo</button>
        <button type="button" className={quietButton} onClick={() => run(async () => picture(await (await fetch("/emblem.webp")).blob()))}>CEVA emblem</button>
        <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { const [chosen] = e.target.files; e.target.value = ""; if (chosen) run(() => picture(chosen)); }} />
      </div>
      {pen && <><p className="text-sm text-dim">Draw on the photo.</p><div className="pe-row"><Colour label="Pen colour" value={pen.colour} onChange={(colour) => change({ pen: { ...pen, colour } })} /></div><Slide label="Pen size" min={1} max={Math.round(long / 20)} value={pen.thick} onChange={(thick) => change({ pen: { ...pen, thick } })} /></>}
      {!pen && !mark && marks.length > 0 && <p className="text-sm text-dim">Press something on the photo to change it.</p>}
      {marks.length > 1 && !pen && <label className="block text-sm font-semibold">Chosen thing<select className={`${inputClass} font-normal`} value={picked ?? ""} onChange={(e) => change({ picked: e.target.value || null })}><option value="">None</option>{marks.map((m, i) => <option key={m.id} value={m.id}>{i + 1}. {m.type === "text" ? m.text.slice(0, 30) : { arrow: "Arrow", line: "Line", pen: "Drawing", box: "Box", circle: "Circle", picture: "Picture" }[m.type]}</option>)}</select></label>}
      {mark?.type === "text" && (
        <>
          <label className="block text-sm font-semibold">Words<textarea rows={2} maxLength={300} value={mark.text} onChange={(e) => set({ text: e.target.value })} className={`${inputClass} font-normal`} /></label>
          <label className="block text-sm font-semibold">Letters<select value={mark.font} onChange={(e) => set({ font: e.target.value })} className={`${inputClass} font-normal`}>{Object.entries(FONTS).map(([font, words]) => <option key={font} value={font}>{words}</option>)}</select></label>
          <Slide label="Size" min={8} max={Math.round(long / 3)} value={Math.round(mark.size)} onChange={(n) => set({ size: n })} />
          <div className="pe-row">
            <button type="button" className={quietButton} aria-pressed={mark.bold} onClick={() => set({ bold: !mark.bold })}>Bold</button>
            <button type="button" className={quietButton} aria-pressed={Boolean(mark.edge)} onClick={() => set({ edge: mark.edge ? "" : "#000000" })}>Edge</button>
            <button type="button" className={quietButton} aria-pressed={Boolean(mark.backing)} onClick={() => set({ backing: mark.backing ? "" : "#1060b0" })}>Background</button>
          </div>
          <Choices label="Lines" options={[["left", "Left"], ["center", "Middle"], ["right", "Right"]]} value={mark.align} onChange={(align) => set({ align })} />
        </>
      )}
      {mark && (
        <>
          <div className="pe-row">
            {mark.type !== "picture" && <Colour label="Colour" value={mark.colour} onChange={(colour) => set({ colour })} />}
            {mark.edge && <Colour label="Edge" value={mark.edge} onChange={(edge) => set({ edge })} />}
            {mark.backing && <Colour label="Background" value={mark.backing} onChange={(backing) => set({ backing })} />}
            {["box", "circle"].includes(mark.type) && <button type="button" className={quietButton} aria-pressed={Boolean(mark.filled)} onClick={() => set({ filled: !mark.filled })}>Filled</button>}
          </div>
          {!["text", "picture"].includes(mark.type) && !mark.filled && <Slide label="Thickness" min={1} max={Math.round(long / 20)} value={mark.thick} onChange={(thick) => set({ thick })} />}
          <Slide label="Solid" min={10} max={100} value={Math.round((mark.opacity ?? 1) * 100)} shown={`${Math.round((mark.opacity ?? 1) * 100)}%`} onChange={(n) => set({ opacity: n / 100 })} />
          <Slide label="Turn" min={-180} max={180} value={Math.round(mark.rotation ?? 0)} shown={`${Math.round(mark.rotation ?? 0)}°`} onChange={(rotation) => set({ rotation })} />
          <div className="pe-row">
            <button type="button" className={quietButton} onClick={() => { const id = `m${crypto.randomUUID().slice(0, 8)}`; change({ marks: [...marks, { ...mark, id, x: mark.x + long / 40, y: mark.y + long / 40 }], picked: id }); }}>Copy</button>
            <button type="button" className={quietButton} onClick={() => change({ marks: [...marks.filter((m) => m !== mark), mark] })}>To the front</button>
            <button type="button" className={quietButton} onClick={() => change({ marks: marks.filter((m) => m !== mark), picked: null })}>Delete</button>
          </div>
          <p className="text-sm text-dim">Arrow keys move it in small steps. With Shift they move it further.</p>
        </>
      )}
    </>
  );
}
