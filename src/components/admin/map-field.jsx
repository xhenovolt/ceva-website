"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import { findPlaces, openMapAddress } from "@/app/admin/(panel)/media/actions";
import { isShortMap, mapEmbed, MAX_MAP_ZOOM, MIN_ZOOM, near, readPlace, START, streetEmbed, streetLink } from "@/lib/blocks/map";
import { buttonClass, inputClass, quietButton } from "./styles";

const PIN = '<svg viewBox="0 0 32 44" width="32" height="44" aria-hidden="true"><path d="M16 43S30 27 30 16A14 14 0 0 0 2 16c0 11 14 27 14 27Z" fill="#d93025" stroke="#fff" stroke-width="2"/><circle cx="16" cy="16" r="5.500" fill="#fff"/></svg>';

const from = (href, words) => `© <a href="${href}" target="_blank" rel="noreferrer">${words}</a>`;
/** What to choose on: a drawn map, or pictures from above, where single roofs can be seen. */
const GROUNDS = {
  map: { label: "Map", url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxNativeZoom: 19, attribution: from("https://www.openstreetmap.org/copyright", "OpenStreetMap") },
  satellite: { label: "Satellite", url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", maxNativeZoom: 18, attribution: from("https://www.esri.com", "Esri, Vantor, Earthstar Geographics, and the GIS User Community") },
};

/** Two or more ways to look at the same thing. */
const Views = ({ label, views, now, onChoose }) => (
  <div role="group" aria-label={label} className="flex rounded-lg bg-soft p-0.5">
    {Object.entries(views).map(([key, words]) => <button key={key} type="button" aria-pressed={now === key} onClick={() => onChoose(key)} className="min-h-10 cursor-pointer rounded-md px-3 text-sm font-semibold text-dim hover:text-ink aria-pressed:bg-panel aria-pressed:text-brand aria-pressed:shadow-sm">{words}</button>)}
  </div>
);

/** The map to choose on. Dragging the pin, or pressing anywhere, moves the place. */
function Chooser({ spot, onMove, ground }) {
  const [ready, setReady] = useState(null);
  const box = useRef(null), map = useRef(null), pin = useRef(null), tell = useRef(onMove), first = useRef(spot);
  useEffect(() => { tell.current = onMove; });
  useEffect(() => {
    let gone = false, made;
    import("leaflet").then(({ default: L }) => {
      if (gone) return;
      const { lat, lng, zoom } = first.current;
      made = L.map(box.current, { minZoom: MIN_ZOOM, maxZoom: MAX_MAP_ZOOM }).setView([lat, lng], zoom);
      const marker = L.marker([lat, lng], { draggable: true, autoPan: true, keyboard: true, title: "Drag me to the place", alt: "The chosen place", icon: L.divIcon({ html: PIN, className: "", iconSize: [32, 44], iconAnchor: [16, 43] }) }).addTo(made);
      const at = ({ lat: a, lng: b }) => ({ lat: near(a), lng: near(L.Util.wrapNum(b, [-180, 180], true)) });
      marker.on("drag", () => tell.current({ ...at(marker.getLatLng()), pin: true }));
      made.on("click", (e) => { marker.setLatLng(e.latlng); tell.current({ ...at(e.latlng), pin: true }); });
      made.on("zoomend", () => tell.current({ zoom: made.getZoom() }));
      map.current = made;
      pin.current = marker;
      setReady({ L, map: made });
    });
    return () => { gone = true; made?.remove(); map.current = null; };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const { url, maxNativeZoom, attribution } = GROUNDS[ground];
    const layer = ready.L.tileLayer(url, { maxNativeZoom, maxZoom: MAX_MAP_ZOOM, referrerPolicy: "strict-origin-when-cross-origin", attribution }).addTo(ready.map);
    return () => { layer.remove(); };
  }, [ready, ground]);
  const { lat, lng, zoom } = spot;
  useEffect(() => {
    const now = pin.current?.getLatLng();
    if (!map.current || (Math.abs(now.lat - lat) < 1e-5 && Math.abs(now.lng - lng) < 1e-5 && map.current.getZoom() === zoom)) return;
    pin.current.setLatLng([lat, lng]);
    map.current.setView([lat, lng], zoom);
  }, [lat, lng, zoom]);
  return <div ref={box} className="isolate h-[45dvh] min-h-64 w-full rounded-lg bg-soft" />;
}

function Window({ start, onUse, onClose, useLabel = "Use this place" }) {
  const dialog = useRef(null);
  const [spot, setSpot] = useState(start);
  const [shown, setShown] = useState(start);
  const [ground, setGround] = useState("map");
  const [side, setSide] = useState("visitors");
  const [find, setFind] = useState("");
  const [state, setState] = useState({});
  useEffect(() => { dialog.current.showModal(); }, []);
  // Google's map follows half a second after the pin stops, so that it is not loaded again at every step.
  useEffect(() => { const timer = setTimeout(() => setShown(spot), 600); return () => clearTimeout(timer); }, [spot]);
  const move = (part) => setSpot((now) => ({ ...now, ...part }));
  const step = (up, right) => { const by = 40 / 2 ** spot.zoom; move({ lat: near(spot.lat + up * by), lng: near(spot.lng + right * by), pin: true }); };

  async function search() {
    const words = find.trim();
    if (!words) return;
    const place = readPlace(words);
    if (place) { move({ zoom: 17, ...place, pin: true }); setState({ message: "The pin is there now." }); return; }
    setState({ busy: true });
    const ask = /^https?:/i.test(words) || isShortMap(words) ? openMapAddress({ address: words }) : findPlaces({ words });
    const answer = await ask.catch(() => ({ ok: false, message: "No answer. Check your connection and try again." }));
    if (!answer.ok) return setState({ message: answer.message });
    if (answer.place) { move({ zoom: 17, ...answer.place, pin: true }); return setState({ message: "The pin is there now." }); }
    setState(answer.places.length ? { places: answer.places } : { message: "Nothing found. Try the name of the town, or move the pin yourself." });
  }

  return (
    <dialog ref={dialog} aria-label="Choose the place" onCancel={(e) => { e.preventDefault(); onClose(); }} onKeyDown={(e) => e.stopPropagation()} className="m-auto max-h-[94dvh] w-[min(72rem,96vw)] overflow-y-auto rounded-2xl bg-panel p-4 text-ink backdrop:bg-black/60 md:p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-xl font-bold">Choose the place</h2>
        <button type="button" className={quietButton} onClick={onClose}>Close</button>
        <button type="button" className={buttonClass} onClick={() => onUse(spot)}>{useLabel}</button>
      </div>
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <label className="grow basis-64 text-sm font-semibold">Search for a place, or paste an address from Google Maps
          <input type="text" value={find} maxLength={2000} placeholder="Iganga Main Hospital" onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }} className={`${inputClass} font-normal`} />
        </label>
        <button type="button" className={quietButton} disabled={state.busy} onClick={search}>{state.busy ? "Searching…" : "Search"}</button>
      </div>
      <p role="status" className="mb-2 text-sm font-semibold empty:hidden">{state.message}</p>
      {state.places && <ul className="mb-3 max-h-40 overflow-y-auto rounded-lg border border-line">{state.places.map((p) => <li key={`${p.lat},${p.lng}`}><button type="button" className="min-h-11 w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-soft" onClick={() => { move({ lat: p.lat, lng: p.lng, zoom: p.zoom, pin: true }); setState({}); }}>{p.name}</button></li>)}</ul>}
      <div className="grid gap-4 md:grid-cols-2">
        <section aria-label="Move the pin">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Drag the pin, or press the spot</h3>
            <Views label="Kind of map" views={{ map: GROUNDS.map.label, satellite: GROUNDS.satellite.label }} now={ground} onChoose={setGround} />
          </div>
          <Chooser spot={spot} onMove={move} ground={ground} />
          <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Move the pin a little">
            {[["←", "left", 0, -1], ["→", "right", 0, 1], ["↑", "up", 1, 0], ["↓", "down", -1, 0]].map(([sign, words, up, right]) => <button key={words} type="button" className={`${quietButton} min-w-11`} aria-label={`Move the pin ${words}`} onClick={() => step(up, right)}>{sign}</button>)}
            <span className="text-sm text-dim tabular-nums">{spot.lat}, {spot.lng}</span>
          </div>
        </section>
        <section aria-label="Check the place">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Check the place</h3>
            <Views label="What to check with" views={{ visitors: "What visitors see", street: "Street view" }} now={side} onChoose={setSide} />
          </div>
          <iframe key={side} src={side === "street" ? streetEmbed(shown) : mapEmbed(shown)} title={side === "street" ? "Google Street View at the pin" : "Preview of the Google map"} referrerPolicy="strict-origin-when-cross-origin" className="h-[45dvh] min-h-64 w-full rounded-lg bg-soft" />
          {side === "street" && <p className="mt-2 text-sm text-dim">Only you see this, not visitors. If it says “No Street View available”, Google has no street pictures there: try a main road, or use Satellite. <a href={streetLink(shown)} target="_blank" rel="noreferrer" className="text-brand underline">Open it in Google Maps</a></p>}
          <label className="mt-2 block text-sm font-semibold">Name of the place
            <input type="text" value={spot.name} maxLength={120} placeholder="Iganga, Uganda" onChange={(e) => move({ name: e.target.value })} className={`${inputClass} font-normal`} />
          </label>
          <label className="mt-2 flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-brand" checked={spot.pin} onChange={(e) => move({ pin: e.target.checked })} />Show the exact pin. Without it, Google looks for the name, which suits a whole town.</label>
        </section>
      </div>
    </dialog>
  );
}

/** A place for a Google map, with a small preview. */
export function MapField({ label, value, onChange, keep, useLabel }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2 text-base text-ink">
      {label && <p className="text-sm font-semibold">{label}</p>}
      {value && <iframe src={mapEmbed(value)} title="Preview of the chosen place" loading="lazy" className="aspect-4/3 w-full rounded-lg bg-soft" />}
      {value && <p className="text-sm text-dim">{value.name || `${value.lat}, ${value.lng}`}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={quietButton} onClick={() => setOpen(true)}>{value ? "Change the place" : "Choose the place"}</button>
        {value && !keep && <button type="button" className={quietButton} onClick={() => onChange(null)}>Remove</button>}
      </div>
      {open && <Window useLabel={useLabel} start={value ?? { ...START, name: "", pin: true }} onClose={() => setOpen(false)} onUse={(spot) => { onChange(spot); setOpen(false); }} />}
    </div>
  );
}
