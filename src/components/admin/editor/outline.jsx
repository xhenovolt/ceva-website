"use client";

import { useGetPuck } from "@puckeditor/core";
import { useState } from "react";
import { BLOCKS } from "@/components/blocks";
import { ABOUT, firstWords } from "@/lib/blocks/about";
import { Icon } from "../icons";
import { ROOT, sectionTools, usePuck } from "./context";
import { Sketch } from "./sketch";

const slotsOf = (type) => Object.entries(BLOCKS[type]?.fields ?? {}).filter(([, f]) => f.kind === "slot");

function Sections({ items, zone, chosen }) {
  const get = useGetPuck();
  const [drag, setDrag] = useState(null), [over, setOver] = useState(null);
  return (
    <ol className="ed-list">
      {items.map((item, index) => {
        const label = BLOCKS[item.type]?.label ?? item.type, words = firstWords(item), hidden = item.props.look?.hidden;
        const tools = () => sectionTools(get, { index, zone });
        return (
          <li
            key={item.props.id} draggable data-over={over === index && drag !== null && drag !== index ? (drag < index ? "below" : "above") : undefined}
            onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.effectAllowed = "move"; setDrag(index); }}
            onDragOver={(e) => { if (drag === null) return; e.preventDefault(); e.stopPropagation(); setOver(index); }}
            onDrop={(e) => { if (drag === null) return; e.preventDefault(); e.stopPropagation(); if (drag !== index) sectionTools(get, { index: drag, zone }).move(index); }}
            onDragEnd={() => { setDrag(null); setOver(null); }}
          >
            <div className="ed-item" data-on={chosen === item.props.id || undefined} data-hidden={hidden || undefined}>
              <button type="button" className="ed-choose" aria-current={chosen === item.props.id || undefined} onClick={() => tools().choose()}>
                <Sketch draw={ABOUT[item.type]?.draw ?? "o4,4,40,24"} />
                <span className="min-w-0 flex-1"><strong>{words || label}</strong><span>{words ? label : "No words yet"}{hidden && ", hidden"}</span></span>
              </button>
              <span className="ed-moves">
                <button type="button" aria-label={`Move up: ${words || label}`} disabled={index === 0} onClick={() => tools().move(index - 1)}><Icon name="up" className="size-4" /></button>
                <button type="button" aria-label={`Move down: ${words || label}`} disabled={index === items.length - 1} onClick={() => tools().move(index + 1)}><Icon name="down" className="size-4" /></button>
              </span>
            </div>
            {slotsOf(item.type).map(([name, field]) => item.props[name]?.length > 0 && (
              <div key={name} className="ed-inside"><h3>{field.label}</h3><Sections items={item.props[name]} zone={`${item.props.id}:${name}`} chosen={chosen} /></div>
            ))}
          </li>
        );
      })}
    </ol>
  );
}

/** Every section of the page in order, known by its first words. */
export function Outline() {
  const items = usePuck((s) => s.appState.data.content);
  const chosen = usePuck((s) => s.selectedItem?.props.id);
  return (
    <div className="ed-panel">
      <div className="ed-panel-top"><h2>Sections on this page</h2><p>{items.length ? "Press one to go to it. Drag it, or use the arrows, to move it." : "There are none yet. Press Add to start."}</p></div>
      <Sections items={items} zone={ROOT} chosen={chosen} />
    </div>
  );
}
