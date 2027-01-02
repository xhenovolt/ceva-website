"use client";

import { ActionBar, useGetPuck } from "@puckeditor/core";
import { useContext } from "react";
import { BLOCKS } from "@/components/blocks";
import { Icon } from "../icons";
import { EditorContext, isSmall, sectionTools, usePuck } from "./context";

/** The bar on the chosen section. */
export function SectionBar({ label, children, parentAction }) {
  const { openFree } = useContext(EditorContext);
  const get = useGetPuck();
  const at = usePuck((s) => s.appState.ui.itemSelector);
  const type = usePuck((s) => s.selectedItem?.type), hidden = usePuck((s) => s.selectedItem?.props.look?.hidden);
  const count = usePuck((s) => { const id = s.selectedItem?.props.id, parent = id && s.getParentById(id); return at?.zone && parent && at.zone !== "root:default-zone" ? parent.props[at.zone.split(":")[1]]?.length : s.appState.data.content.length; });
  const tools = () => sectionTools(get, at);
  return (
    <ActionBar>
      <ActionBar.Group>{parentAction}{label && <ActionBar.Label label={label} />}</ActionBar.Group>
      <ActionBar.Group>
        {!BLOCKS[type]?.topLevel && <ActionBar.Action label="Place photos, videos and words anywhere" onClick={openFree}><Icon name="pictures" className="ed-i" /><span className="ed-long">Photo or video</span></ActionBar.Action>}
      </ActionBar.Group>
      <ActionBar.Group>
        <ActionBar.Action label="Move up" disabled={!at || at.index === 0} onClick={() => tools().move(at.index - 1)}><Icon name="up" className="ed-i" /></ActionBar.Action>
        <ActionBar.Action label="Move down" disabled={!at || at.index >= (count ?? 0) - 1} onClick={() => tools().move(at.index + 1)}><Icon name="down" className="ed-i" /></ActionBar.Action>
        <ActionBar.Action label={hidden ? "Show to visitors again" : "Hide from visitors"} active={Boolean(hidden)} onClick={() => tools().hide()}><Icon name={hidden ? "hide" : "eye"} className="ed-i" /></ActionBar.Action>
        {children}
      </ActionBar.Group>
    </ActionBar>
  );
}

/** Undoes the zoom of the page, so that the button is as large as the others on the screen. */
function unzoom(button) {
  const inside = button?.ownerDocument.defaultView, frame = inside?.frameElement;
  if (!frame) return;
  const fit = () => { button.style.scale = Math.min(3, inside.innerWidth / frame.getBoundingClientRect().width || 1); };
  fit();
  // Puck writes the zoom on a box around the page, and glides to it.
  const sheet = frame.closest('[class*="PuckCanvas-root"]');
  if (!sheet) return;
  let later;
  const watch = new MutationObserver(() => { clearTimeout(later); later = setTimeout(fit, 250); });
  watch.observe(sheet, { attributes: true, attributeFilter: ["style"] });
  return () => { clearTimeout(later); watch.disconnect(); };
}

/** The line around a section, with a button at the bottom for adding another one below it. */
export function SectionEdge({ children, isSelected }) {
  const get = useGetPuck();
  return (
    <>
      {children}
      {isSelected && (
        <button ref={unzoom} type="button" className="ed-below" onClick={(e) => { e.stopPropagation(); get().dispatch({ type: "setUi", ui: { plugin: { current: "blocks" }, leftSideBarVisible: true, ...(isSmall() && { mobilePanelExpanded: true }) } }); }}>
          <Icon name="plus" className="ed-i" />Add below
        </button>
      )}
    </>
  );
}
