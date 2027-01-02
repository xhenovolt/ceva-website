"use client";

import { Drawer, useGetPuck } from "@puckeditor/core";
import { useState } from "react";
import { BLOCKS, CATEGORIES } from "@/components/blocks";
import { ABOUT, findBlocks, READY, readyProps } from "@/lib/blocks/about";
import { initialValues } from "@/lib/blocks/fields";
import { Icon } from "../icons";
import { isSmall, ROOT, showSection, usePuck } from "./context";
import { Sketch } from "./sketch";

/** Blocks that hold other blocks, and those that stand on a page only, cannot go inside columns. */
export const WITH_SLOTS = Object.keys(BLOCKS).filter((type) => BLOCKS[type].topLevel || Object.values(BLOCKS[type].fields).some((f) => f.kind === "slot"));

/** The list makes each row a button for dragging. Keyboards and screen readers get the real button in it instead. */
function plainRow(row) {
  const box = row?.closest("[data-puck-drawer-item]");
  if (!box) return;
  const tidy = () => { for (const name of ["role", "tabindex", "aria-pressed", "aria-grabbed", "aria-disabled", "aria-roledescription", "aria-describedby"]) if (box.hasAttribute(name)) box.removeAttribute(name); };
  tidy();
  const watch = new MutationObserver(tidy);
  watch.observe(box, { attributes: true });
  return () => watch.disconnect();
}

function Row({ name, says, draw, onAdd }) {
  return (
    <div ref={plainRow} className="ed-row" onClick={onAdd}>
      <Sketch draw={draw} />
      <span className="min-w-0 flex-1"><strong>{name}</strong>{says && <span>{says}</span>}</span>
      <button type="button" className="ed-add" aria-label={`Add: ${name}`} onClick={(e) => { e.stopPropagation(); onAdd(); }}><Icon name="plus" /></button>
    </div>
  );
}

/** The list of sections to add: press one, or drag it to its place on the page. */
export function Picker() {
  const [query, setQuery] = useState(""), [group, setGroup] = useState("all");
  const get = useGetPuck();
  const allowed = usePuck((s) => s.config.components);
  const chosen = usePuck((s) => s.selectedItem?.type);

  function add(type, props) {
    const { appState, dispatch } = get();
    const at = appState.ui.itemSelector, inside = at && at.zone && at.zone !== ROOT;
    // Something that cannot go inside a column goes below the whole page instead of nowhere.
    const spot = !at || (inside && WITH_SLOTS.includes(type)) ? { index: appState.data.content.length, zone: ROOT } : { index: at.index + 1, zone: at.zone ?? ROOT };
    const id = `${type}-${crypto.randomUUID()}`;
    dispatch({ type: "insert", componentType: type, destinationIndex: spot.index, destinationZone: spot.zone, id, recordHistory: !props });
    if (props) dispatch({ type: "replace", destinationIndex: spot.index, destinationZone: spot.zone, data: { type, props: { ...props, id } } });
    dispatch({ type: "setUi", ui: { itemSelector: spot, ...(isSmall() && { leftSideBarVisible: false }) } });
    showSection(id);
  }

  const all = Object.keys(allowed).map((type) => ({ type, name: BLOCKS[type].label, category: BLOCKS[type].category, ...ABOUT[type] }));
  const ready = group === "all" || group === "ready" ? findBlocks(query, READY.filter((r) => allowed[r.type])) : [];
  const shown = Object.entries(CATEGORIES).filter(([key]) => group === "all" || group === key).map(([key, title]) => [title, findBlocks(query, all.filter((b) => b.category === key))]).filter(([, list]) => list.length);
  return (
    <div className="ed-panel">
      <div className="ed-panel-top">
        <h2>Add a section</h2>
        <p>{chosen ? <>It goes below <strong>{BLOCKS[chosen].label}</strong>.</> : "It goes at the end of the page."} You can also drag it to its place.</p>
        <label className="ed-find"><Icon name="search" /><span className="sr-only">Find a section</span><input type="search" placeholder="Photo, list, map…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <div className="ed-chips" role="group" aria-label="Kind of section">
          {Object.entries({ all: "All", ready: "Ready-made", ...CATEGORIES }).map(([key, words]) => <button key={key} type="button" aria-pressed={group === key} onClick={() => setGroup(key)}>{words}</button>)}
        </div>
      </div>
      <Drawer>
        {shown.map(([title, list]) => (
          <section key={title} className="ed-group">
            <h3>{title}</h3>
            {list.map((b) => <Drawer.Item key={b.type} name={b.type} label={b.name}>{() => <Row {...b} onAdd={() => add(b.type)} />}</Drawer.Item>)}
          </section>
        ))}
      </Drawer>
      {ready.length > 0 && (
        <section className="ed-group ed-ready">
          <h3>Ready-made</h3>
          {ready.map((r) => <Row key={r.name} {...r} onAdd={() => add(r.type, readyProps(r, BLOCKS[r.type], initialValues))} />)}
        </section>
      )}
      {!shown.length && !ready.length && <p className="ed-none" role="status">Nothing matches “{query}”. Try a shorter word.</p>}
    </div>
  );
}
