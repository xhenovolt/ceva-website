import { createUsePuck } from "@puckeditor/core";
import { createContext } from "react";

export const EditorContext = createContext(null);
/** Shared sections, forms, entries and others that are kept elsewhere. */
export const EMPTY = { sections: [], forms: [], media: new Map() };
export const SharedContext = createContext(EMPTY);

export const usePuck = createUsePuck();
export const ROOT = "root:default-zone";

/** On small screens the panels lie over the page, so they close once their work is done. */
export const isSmall = () => !window.matchMedia("(min-width: 638px)").matches;

/** Brings a section into view in the page. It may still have to be drawn. */
export function showSection(id) {
  setTimeout(() => {
    const frame = document.querySelector(".ed iframe")?.contentDocument;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    frame?.querySelector(`[data-puck-component="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  }, 120);
}

/** What can be done to the section at `place` ({ index, zone }). `get` comes from `useGetPuck`. */
export function sectionTools(get, place) {
  const { dispatch, getItemBySelector } = get();
  const item = place && getItemBySelector(place);
  return {
    move(to) {
      dispatch({ type: "reorder", sourceIndex: place.index, destinationIndex: to, destinationZone: place.zone });
      dispatch({ type: "setUi", ui: { itemSelector: { index: to, zone: place.zone } } });
      showSection(item.props.id);
    },
    hide() {
      dispatch({ type: "replace", destinationIndex: place.index, destinationZone: place.zone, data: { ...item, props: { ...item.props, look: { ...item.props.look, hidden: !item.props.look?.hidden } } } });
    },
    choose() {
      dispatch({ type: "setUi", ui: { itemSelector: place, ...(isSmall() && { leftSideBarVisible: false }) } });
      showSection(item.props.id);
    },
  };
}
