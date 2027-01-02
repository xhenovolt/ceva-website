"use client";

import { useState } from "react";
import { saveMap } from "@/app/admin/(panel)/map/actions";
import { MapField } from "./map-field";
import { Badge } from "./ui";

function Place({ map }) {
  const [spot, setSpot] = useState(map.spot);
  const [state, setState] = useState({});
  async function save(next) {
    const before = spot;
    setSpot(next);
    setState({ message: "Saving…" });
    const answer = await saveMap({ pageId: map.pageId, blockId: map.blockId, spot: next }).catch(() => ({ ok: false, message: "Not saved. Check your connection and try again." }));
    if (!answer.ok) setSpot(before);
    setState({ message: answer.message, bad: !answer.ok });
  }
  return (
    <li className="adm-card max-w-2xl space-y-3">
      <h2 className="text-xl font-bold">{map.heading || "Map"}</h2>
      <p className="flex flex-wrap items-center gap-2 text-sm text-dim">On the page {map.title} ({map.path}) {!map.live && <Badge>Not on the live page yet</Badge>}</p>
      <MapField value={spot} onChange={save} keep useLabel="Save this place" />
      <p role="status" className={`font-semibold empty:hidden ${state.bad ? "text-bad" : "text-good"}`}>{state.message}</p>
    </li>
  );
}

/** Every map on the website. A new place is saved as soon as it is chosen. */
export const MapPlaces = ({ maps }) => <ul className="space-y-5">{maps.map((map) => <Place key={`${map.pageId}-${map.blockId}`} map={map} />)}</ul>;
