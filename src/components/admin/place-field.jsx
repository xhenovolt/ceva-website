"use client";

import { useGetPuck } from "@puckeditor/core";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BLOCKS } from "@/components/blocks";
import { Section } from "@/components/blocks/parts";
import { hasVisual } from "@/components/blocks/visual";
import { ALIGNS, MIN_WIDTH, moved, onPhone, STARTS } from "@/lib/blocks/place";
import { buttonClass, quietButton } from "./styles";

export const SCREENS = { computer: ["Computer", 1280, 720], phone: ["Phone", 360, 720] };
export const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const SMALL = 0.5;
const BIG = 5;
const STAGE_CSS = "html,body{margin:0;overflow:hidden}[data-words]{outline:3px dashed var(--d-brand);outline-offset:4px;cursor:move;touch-action:none;user-select:none;pointer-events:auto!important}.site :is(a,button,summary,video){pointer-events:none!important}.b-play,.b-moving-tools,.b-film-button,.b-film-press{display:none!important}";

/** What a block looks like when only the words being placed matter. `n` is the slide, where there are slides. */
function staged({ type, props }, n, place) {
  const look = { ...props.look, hidden: false, show: "all" };
  const quiet = { plays: "press", seconds: "0", look };
  if (type === "Slides") return { ...props, ...quiet, items: [{ ...props.items[n], plays: "press", words: "free", place }] };
  if (type === "Hero") return { ...props, ...quiet, layout: "over", place };
  return { ...props, ...quiet, heading: "", layout: "grid", words: "over", place, items: props.items.filter((item) => hasVisual(item) && (type !== "Gallery" || item.caption)).slice(0, 1) };
}

/** The same block with the words placed by hand. */
function placed({ type, props }, n, place) {
  if (type === "Slides") return { ...props, items: props.items.map((item, i) => (i === n ? { ...item, words: "free", place } : item)) };
  return { ...props, place, ...(type === "Hero" ? { layout: "over" } : { words: "over" }) };
}

/**
 * The real section at the real width of a screen, made smaller to fit. `grab` gets a press and returns what to do
 * with each move in pixels. `tall` shows all of a high section instead of one screen of it.
 */
export function Stage({ screen, label, onMove, grab, css = STAGE_CSS, tall, children }) {
  const [, width, one] = SCREENS[screen];
  const [full, setFull] = useState(one);
  const height = tall ? full : one;
  const sheet = useRef(null);
  const box = useRef(null);
  const [inside, setInside] = useState(null);
  const [scale, setScale] = useState(0.4);
  const from = useRef(null);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / width, tall ? 1 : (window.innerHeight * 0.5) / height)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [width, height, tall]);
  useEffect(() => { if (sheet.current) sheet.current.textContent = css; }, [css, inside]);
  useEffect(() => {
    if (!tall || !inside) return;
    // It only grows: a section as high as the screen would otherwise chase its own height.
    const watch = new ResizeObserver(() => setFull((old) => Math.min(4000, Math.max(old, inside.scrollHeight))));
    watch.observe(inside.firstElementChild);
    return () => watch.disconnect();
  }, [tall, inside]);

  function ready(frame) {
    const doc = frame?.contentDocument;
    if (!doc || doc.body.dataset.ready) return;
    doc.body.dataset.ready = "1";
    for (const sheet of document.querySelectorAll("style, link[rel=stylesheet]")) doc.head.append(doc.importNode(sheet, true));
    const own = doc.createElement("style");
    sheet.current = own;
    doc.head.append(own);
    setInside(doc.body);
  }

  function press(event) {
    if (grab) {
      const go = grab(event);
      if (!go) return;
      event.preventDefault();
      from.current = { x: event.clientX, y: event.clientY, go };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    const words = event.target.closest("[data-words]");
    if (!words) return;
    event.preventDefault();
    const around = words.parentElement;
    const css = around.ownerDocument.defaultView.getComputedStyle(around);
    const room = (size, one, two, own) => size - Number.parseFloat(css[one]) - Number.parseFloat(css[two]) - own;
    from.current = {
      x: event.clientX, y: event.clientY,
      across: room(around.clientWidth, "paddingLeft", "paddingRight", words.offsetWidth), down: room(around.clientHeight, "paddingTop", "paddingBottom", words.offsetHeight),
      move: onMove(),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function drag(event) {
    const start = from.current;
    if (!start) return;
    if (start.go) return start.go(event.clientX - start.x, event.clientY - start.y);
    const part = (by, room) => (room > 1 ? (by / room) * 100 : 0);
    start.move(part(event.clientX - start.x, start.across), part(event.clientY - start.y, start.down));
  }
  const drop = () => { from.current = null; };
  return (
    <div ref={box} className="grid place-items-center overflow-hidden rounded-lg bg-soft">
      <div style={{ width: width * scale, height: height * scale }} className="overflow-hidden">
        {/* A new frame for each screen, so that its styles measure the right width. */}
        <iframe key={screen} ref={ready} onLoad={(e) => ready(e.currentTarget)} title={label} style={{ width, height, border: 0, transform: `scale(${scale})`, transformOrigin: "0 0" }} />
      </div>
      {inside && createPortal(<div className="site" onPointerDown={press} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onClickCapture={(e) => e.preventDefault()}>{children}</div>, inside)}
    </div>
  );
}

function PlaceWindow({ block, n, start, onSave, onClose }) {
  const [place, setPlace] = useState(start);
  const [screen, setScreen] = useState("computer");
  const now = useRef(start);
  const root = useRef(null);
  const phone = screen === "phone";
  const spot = phone ? onPhone(place) : place;
  const Block = BLOCKS[block.type].render;

  function change(next) { now.current = next; setPlace(next); }
  function put(part) {
    const old = now.current;
    change(phone ? { ...old, phone: { ...onPhone(old), ...part } } : { ...old, ...part });
  }
  const current = () => (phone ? onPhone(now.current) : now.current);
  const by = (dx, dy) => { const { x, y } = moved(current(), dx, dy); put({ x, y }); };
  function startMove() {
    const first = current();
    // The arrow keys then move what was just dragged.
    root.current.focus({ preventScroll: true });
    return (dx, dy) => { const { x, y } = moved(first, dx, dy); put({ x, y }); };
  }
  function press(event) {
    const step = KEYS[event.key];
    if (!step || /^(INPUT|SELECT)$/.test(event.target.tagName)) return;
    event.preventDefault();
    const size = event.shiftKey ? BIG : SMALL;
    by(step[0] * size, step[1] * size);
  }
  const sliders = [["x", "Left to right", 0], ["y", "Top to bottom", 0], ["width", "Widest the words may be", MIN_WIDTH]];
  const arrow = (key, sign, words) => <button type="button" className={`${quietButton} min-w-11`} aria-label={`Move the words ${words}`} onClick={(e) => by(KEYS[key][0] * (e.shiftKey ? BIG : SMALL), KEYS[key][1] * (e.shiftKey ? BIG : SMALL))}>{sign}</button>;
  return (
    <div ref={root} tabIndex={-1} onKeyDown={press} className="space-y-4 outline-none">
      <div className="flex flex-wrap items-center gap-2">
        {Object.entries(SCREENS).map(([key, [words]]) => <button key={key} type="button" aria-pressed={screen === key} className={quietButton} onClick={() => setScreen(key)}>{words}</button>)}
        {phone && place.phone && <button type="button" className={quietButton} onClick={() => change({ ...now.current, phone: null })}>Same place as on a computer</button>}
      </div>
      <Stage key={screen} screen={screen} label="The words on the picture" onMove={startMove}>
        <Section look={{ ...block.props.look, hidden: false, show: "all" }}><Block {...staged(block, n, place)} /></Section>
      </Stage>
      <p className="text-sm text-dim">Drag the words, or use the arrows for tiny steps. Hold Shift for bigger steps. {phone ? "This changes phones only." : "Phones follow this, until you choose another place for them."}</p>
      <div className="grid gap-4 sm:grid-cols-[auto_1fr_1fr_1fr]">
        <div className="flex items-center gap-1" role="group" aria-label="Move in tiny steps">{arrow("ArrowLeft", "←", "left")}{arrow("ArrowUp", "↑", "up")}{arrow("ArrowDown", "↓", "down")}{arrow("ArrowRight", "→", "right")}</div>
        {sliders.map(([name, words, min]) => (
          <label key={name} className="block text-sm font-semibold">{words}: {spot[name]}%
            <input type="range" min={min} max={100} step={SMALL} value={spot[name]} onChange={(e) => put({ [name]: Number(e.target.value) })} className="block h-9 w-full cursor-pointer accent-brand" />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold" id="place-align">Line up the words</span>
        <span role="group" aria-labelledby="place-align" className="flex gap-2">{Object.entries(ALIGNS).map(([key, words]) => <button key={key} type="button" aria-pressed={place.align === key} className={quietButton} onClick={() => change({ ...now.current, align: key })}>{words}</button>)}</span>
        <span className="ml-auto flex gap-2">
          <button type="button" className={quietButton} onClick={onClose}>Cancel</button>
          <button type="button" className={buttonClass} onClick={() => onSave(now.current)}>Use this place</button>
        </span>
      </div>
    </div>
  );
}

/** Opens a window in which staff drag the words of a slide, opening, card or gallery picture to where they want them. */
export function PlaceField({ label, name = "", value }) {
  const puck = useGetPuck();
  const dialog = useRef(null);
  const [work, setWork] = useState(null);
  const [message, setMessage] = useState("");
  const n = Number(name.match(/\[(\d+)\]/)?.[1] ?? 0);

  function open() {
    const { selectedItem: block } = puck();
    if (!block) return;
    const props = block.type === "Slides" ? block.props.items[n] : block.props;
    const ready = block.type === "Hero" || block.type === "Slides" ? hasVisual(props) : block.props.items.some((item) => hasVisual(item) && (block.type !== "Gallery" || item.caption));
    if (!ready) return setMessage(block.type === "Gallery" ? "Add a picture with a caption first." : "Add a picture or video first.");
    setMessage("");
    setWork({ block, start: value ?? STARTS[props.words] ?? STARTS.bottom });
    dialog.current.showModal();
  }
  function close() { dialog.current.close(); setWork(null); }
  function save(props) {
    const { appState, dispatch, selectedItem } = puck();
    const { index, zone = "root:default-zone" } = appState.ui.itemSelector ?? {};
    // The newest copy is changed, and only if the same section is still chosen.
    if (selectedItem?.props.id === work.block.props.id) dispatch({ type: "replace", destinationIndex: index, destinationZone: zone, data: { ...selectedItem, props: props(selectedItem) } });
    close();
  }
  return (
    <div className="text-base text-ink">
      <p className="mb-1 text-sm font-semibold">{label}</p>
      <button type="button" className={quietButton} onClick={open}>{value ? "Move the words" : "Place the words by hand"}</button>
      <p role="status" className="mt-2 text-sm font-semibold text-bad empty:hidden">{message}</p>
      <dialog ref={dialog} aria-label="Place the words" onClose={() => setWork(null)} className="m-auto w-[min(70rem,96vw)] rounded-2xl bg-panel p-5 text-ink backdrop:bg-black/60">
        <h2 className="mb-3 text-xl font-bold">Place the words</h2>
        {work && <PlaceWindow block={work.block} n={n} start={work.start} onClose={close} onSave={(place) => save((block) => placed(block, n, place))} />}
      </dialog>
    </div>
  );
}
