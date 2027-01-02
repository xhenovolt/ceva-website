"use client";

import { useGetPuck } from "@puckeditor/core";
import { useEffect, useRef, useState } from "react";
import { BLOCKS } from "@/components/blocks";
import { isPlaced } from "@/components/blocks/placed";
import { Blocks } from "@/components/blocks/render";
import { initialValues } from "@/lib/blocks/fields";
import { MIN_FREE, moved, resized } from "@/lib/blocks/place";
import { FrameField } from "./frame-field";
import { MediaField } from "./media-field";
import { KEYS, SCREENS, Stage } from "./place-field";
import { buttonClass, inputClass, quietButton } from "./styles";
import { VideoLink } from "./video-link";

const ITEM = () => BLOCKS.Free.fields.look.fields.placed;
const SMALL = 0.5, BIG = 5, CORNER = 56;
const css = (n) => `html,body{margin:0;overflow:hidden}.site :is(a,button,summary,video,iframe,input,select,textarea){pointer-events:none!important}.b-section,.b-section *{animation:none!important}
[data-placed]{outline:3px dashed var(--d-brand);outline-offset:2px;cursor:move;touch-action:none;user-select:none;position:relative;pointer-events:auto!important}[data-placed="${n}"]{outline:5px solid var(--d-brand)}
[data-placed="${n}"]::after{content:"";position:absolute;right:-16px;bottom:-16px;width:36px;height:36px;border-radius:50%;background:var(--d-brand);border:5px solid #fff;cursor:nwse-resize;z-index:9}
.b-layer-behind{z-index:3!important}.b-play,.b-moving-tools,.b-film-button,.b-film-press,.b-is-hidden>.b-hint{display:none!important}`;

/** Every chosen file inside a section, so that it can be drawn without asking the server. */
function filesIn(value, found = new Map()) {
  if (Array.isArray(value)) value.forEach((v) => filesIn(v, found));
  else if (value && typeof value === "object") {
    if (typeof value.id === "string" && ("filename" in value || "alt" in value)) found.set(value.id, value);
    Object.values(value).forEach((v) => filesIn(v, found));
  }
  return found;
}

function Pick({ label, value, options, onChange }) {
  return <label className="block text-sm font-semibold">{label}<select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputClass} font-normal`}>{Object.entries(options).map(([key, words]) => <option key={key} value={key}>{words}</option>)}</select></label>;
}

/** What can be changed about the chosen photo, video or words. */
function Settings({ item, spot, phone, put, set, by, keep }) {
  const f = ITEM().fields;
  const arrow = (key, sign, words) => <button type="button" className={`${quietButton} min-w-11`} aria-label={`Move ${words}`} onClick={(e) => by(...KEYS[key].map((k) => k * (e.shiftKey ? BIG : SMALL)))}>{sign}</button>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Move in tiny steps">{arrow("ArrowLeft", "←", "left")}{arrow("ArrowRight", "→", "right")}{arrow("ArrowUp", "↑", "up")}{arrow("ArrowDown", "↓", "down")}</div>
      {[["width", "Size", MIN_FREE], ["x", "Left to right", 0], ["y", "Top to bottom", 0]].map(([name, words, min]) => (
        <label key={name} className="block text-sm font-semibold">{words}: {spot[name]}%
          <input type="range" min={min} max={100} step={SMALL} value={spot[name]} onChange={(e) => put({ [name]: Number(e.target.value) })} className="block h-9 w-full cursor-pointer accent-brand" />
        </label>
      ))}
      <Pick label="On phones" value={item.phones} options={f.phones.options} onChange={(phones) => set({ phones })} />
      {phone && item.phones === "same" && item.spot.phone && <button type="button" className={quietButton} onClick={() => set({ spot: { ...item.spot, phone: null } })}>Same place as on a computer</button>}
      <Pick label="Lies" value={item.layer} options={f.layer.options} onChange={(layer) => set({ layer })} />
      <MediaField kind="image" label="Photo" value={item.picture} onChange={(picture, file) => { keep(file); set({ picture }); }} />
      <MediaField kind="video" label="Or a video from the library" value={item.video} onChange={(video, file) => { keep(file); set({ video }); }} />
      <VideoLink label={f.videoUrl.label} value={item.videoUrl} onChange={(videoUrl) => set({ videoUrl })} />
      <FrameField label={f.frame.label} value={item.frame} onChange={(frame) => set({ frame })} />
      {(item.video || item.videoUrl) && <Pick label={f.plays.label} value={item.plays} options={f.plays.options} onChange={(plays) => set({ plays })} />}
      <Pick label="Shape" value={item.shape} options={f.shape.options} onChange={(shape) => set({ shape })} />
      <Pick label="Edge" value={item.edge} options={f.edge.options} onChange={(edge) => set({ edge })} />
      <label className="block text-sm font-semibold">{f.words.label}<textarea rows={3} maxLength={f.words.max} value={item.words} onChange={(e) => set({ words: e.target.value })} className={`${inputClass} font-normal`} /></label>
      {item.words && <Pick label="Size of the words" value={item.wordSize} options={f.wordSize.options} onChange={(wordSize) => set({ wordSize })} />}
      {item.words && <div className="flex flex-wrap items-center gap-2 text-sm font-semibold"><label className="flex items-center gap-2"><input type="color" value={item.ground || "#ffffff"} onChange={(e) => set({ ground: e.target.value })} className="h-11 w-14 cursor-pointer rounded border border-edge bg-panel p-1" />Colour behind the words</label>{item.ground && <button type="button" className={quietButton} onClick={() => set({ ground: "" })}>None</button>}</div>}
      <label className="block text-sm font-semibold">{f.href.label}<input type="text" value={item.href} maxLength={500} placeholder="/about or https://…" onChange={(e) => set({ href: e.target.value })} className={`${inputClass} font-normal`} /></label>
    </div>
  );
}

/** Draws one section of a page with what is placed on it. */
export const drawBlock = (block, shared) => function Drawn({ placed, height }) {
  const content = [{ type: block.type, props: { ...block.props, look: { ...block.props.look, placed, height, hidden: false, show: "all" } } }];
  return <Blocks content={content} media={filesIn(content)} sections={new Map(shared.sections.map((s) => [s.id, s.content]))} forms={new Map(shared.forms.map((f) => [f.id, f.form]))} entries={shared.entries} donations={shared.donations} campaign={shared.campaign} />;
};

function Work({ start, draw: Draw, onSave, onClose }) {
  const [items, setItems] = useState(start.placed ?? []);
  const [height, setHeight] = useState(start.height);
  const files = useRef([]);
  const keep = (file) => { if (file) files.current.push(file); };
  const [at, setAt] = useState(0);
  const [screen, setScreen] = useState("computer");
  const now = useRef(items);
  const root = useRef(null);
  const phone = screen === "phone";
  const item = items[at];
  const spotOf = (one) => (phone && one.spot.phone) || one.spot;

  function change(next) { now.current = next; setItems(next); }
  const set = (part, n = at) => change(now.current.map((one, i) => (i === n ? { ...one, ...part } : one)));
  function put(part, n = at) {
    const one = now.current[n];
    const { x, y, width } = { ...spotOf(one), ...part };
    // On the phone screen only the place on phones changes, and the item then keeps that place there.
    set(phone ? { phones: "same", spot: { ...one.spot, phone: { x, y, width } } } : { spot: { ...one.spot, x, y, width } }, n);
  }
  const by = (dx, dy) => { const { x, y } = moved(spotOf(now.current[at]), dx, dy); put({ x, y }); };
  function add(part) {
    const spot = { x: 50, y: 50, width: 30, phone: null };
    change([...now.current, { ...initialValues(ITEM().fields), spot, ...part }]);
    setAt(now.current.length - 1);
  }
  function remove() { change(now.current.filter((_, i) => i !== at)); setAt(Math.max(0, at - 1)); }
  function raise(step) {
    const to = at + step, next = [...now.current];
    if (!next[to]) return;
    [next[at], next[to]] = [next[to], next[at]];
    change(next); setAt(to);
  }

  /** Starts moving, or making bigger when the round corner was taken. */
  function grab(event) {
    const el = event.target.closest?.("[data-placed]");
    if (!el) return null;
    const n = Number(el.dataset.placed), around = el.closest(".b-section"), first = spotOf(now.current[n]);
    setAt(n);
    root.current.focus({ preventScroll: true });
    const all = around.getBoundingClientRect();
    let box = el.getBoundingClientRect();
    // On phones it may still lie under the section, at full width. It is measured at the size it gets once it is moved.
    const under = phone && now.current[n].phones !== "same";
    if (under) { const width = (first.width / 100) * all.width; box = { width, height: box.height * (width / box.width) }; }
    if (!under && n === at && event.clientX > box.right - CORNER && event.clientY > box.bottom - CORNER) return (dx) => put(resized(first, box, all, dx), n);
    const part = (moving, room) => (room > 1 ? (moving / room) * 100 : 0);
    return (dx, dy) => { const { x, y } = moved(first, part(dx, all.width - box.width), part(dy, all.height - box.height)); put({ x, y }, n); };
  }
  function press(event) {
    const step = KEYS[event.key];
    if (!step || !item || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
    event.preventDefault();
    by(...step.map((k) => k * (event.shiftKey ? BIG : SMALL)));
  }

  return (
    <div ref={root} tabIndex={-1} onKeyDown={press} className="outline-none">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {Object.entries(SCREENS).map(([key, [words]]) => <button key={key} type="button" aria-pressed={screen === key} className={quietButton} onClick={() => setScreen(key)}>{words}</button>)}
        <span className="ml-auto flex gap-2">
          <button type="button" className={quietButton} onClick={onClose}>Cancel</button>
          <button type="button" className={buttonClass} onClick={() => onSave({ placed: items.filter(isPlaced), ...(height && { height }) }, files.current)}>Use this</button>
        </span>
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <div className="max-h-[66dvh] overflow-y-auto rounded-lg">
            <Stage key={screen} screen={screen} tall css={css(at)} label="The section, with what you place on it" grab={grab}>
              <Draw placed={items} height={height} />
            </Stage>
          </div>
          <p className="mt-2 text-sm text-dim">Drag to move. Pull the blue dot to change the size. The arrow keys move in tiny steps, and with Shift in bigger ones. {phone ? "What you move here changes phones only." : ""}</p>
        </div>
        <div className="space-y-4 md:max-h-[72dvh] md:overflow-y-auto md:pr-2">
          <div className="space-y-2 rounded-lg border border-line p-3">
            <MediaField kind="image" label="Add a photo" value={null} onChange={(picture, file) => { keep(file); if (picture) add({ picture }); }} />
            <MediaField kind="video" label="Add a video" value={null} onChange={(video, file) => { keep(file); if (video) add({ video, shape: "16x9" }); }} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={quietButton} disabled={items.length >= ITEM().max} onClick={() => add({ words: "Write here" })}>Add words</button>
              <button type="button" className={quietButton} disabled={items.length >= ITEM().max} onClick={() => add({ videoUrl: "https://" })}>Add by video address</button>
            </div>
          </div>
          {height && <Pick label="Least height of this section" value={height} options={BLOCKS.Free.fields.look.fields.height.options} onChange={setHeight} />}
          {items.length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="What is placed here">{items.map((one, n) => <button key={n} type="button" aria-pressed={n === at} className={quietButton} onClick={() => setAt(n)}>{n + 1}. {one.picture ? "Photo" : one.video || one.videoUrl ? "Video" : "Words"}</button>)}</div>}
          {item && (
            <section aria-label={`Number ${at + 1}`} className="space-y-4 rounded-lg border border-line p-3">
              <div className="flex flex-wrap gap-2">
                <button type="button" className={quietButton} disabled={at === items.length - 1} onClick={() => raise(1)}>Forward</button>
                <button type="button" className={quietButton} disabled={at === 0} onClick={() => raise(-1)}>Back</button>
                <button type="button" className={quietButton} onClick={remove}>Remove</button>
              </div>
              <Settings key={at} item={item} spot={spotOf(item)} phone={phone} put={put} set={set} by={by} keep={keep} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The window in which photos, videos and words are put anywhere. It is open while `work` is set:
 * { start: { placed, height }, draw }. `onSave` gets what changed, and the files that were chosen.
 */
export function FreeDialog({ work, onSave, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (work) dialog.current.showModal(); else dialog.current.close();
  }, [work]);
  return (
    <dialog ref={dialog} aria-label="Place photos, videos and words" onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }} onKeyDown={(e) => e.stopPropagation()} className="m-auto max-h-[96dvh] w-[min(84rem,97vw)] overflow-y-auto rounded-2xl bg-panel p-4 text-base font-normal text-ink backdrop:bg-black/60">
      <h2 className="mb-3 text-xl font-bold">Place photos, videos and words anywhere</h2>
      {work && <Work {...work} onSave={onSave} onClose={onClose} />}
    </dialog>
  );
}

/** The same window for the section that is chosen in the page editor. It opens while `open` is set. */
export function FreeWindow({ open, shared, onClose }) {
  const puck = useGetPuck();
  const [work, setWork] = useState(null);
  useEffect(() => {
    if (!open) return;
    const { selectedItem: block } = puck();
    if (!block || BLOCKS[block.type]?.topLevel) return onClose();
    const { placed, height = "auto" } = block.props.look;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the section is copied once, when the window opens
    setWork({ id: block.props.id, start: { placed, height }, draw: drawBlock(block, shared) });
  }, [open, puck, onClose, shared]);
  function close() { setWork(null); onClose(); }
  function save(part) {
    const { appState, dispatch, selectedItem } = puck();
    const { index, zone = "root:default-zone" } = appState.ui.itemSelector ?? {};
    // The newest copy is changed, and only if the same section is still chosen.
    if (selectedItem?.props.id === work.id) dispatch({ type: "replace", destinationIndex: index, destinationZone: zone, data: { ...selectedItem, props: { ...selectedItem.props, look: { ...selectedItem.props.look, ...part } } } });
    close();
  }
  return <FreeDialog work={work} onSave={save} onClose={close} />;
}
