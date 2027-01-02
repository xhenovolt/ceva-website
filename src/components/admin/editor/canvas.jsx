"use client";

import { useGetPuck } from "@puckeditor/core";
import { useEffect } from "react";
import { usePuck } from "./context";

/** The page itself, with a friendly start when it is empty. */
export function Canvas({ children }) {
  const empty = usePuck((s) => s.appState.data.content.length === 0);
  const get = useGetPuck();
  return (
    <>
      {children}
      {empty && (
        <div className="ed-empty">
          <h2>This page is empty</h2>
          <p>Start with a page opening, and add the rest below it. Nobody sees the page until you publish it.</p>
          <button type="button" className="adm-btn adm-btn-main" onClick={() => get().dispatch({ type: "setUi", ui: { plugin: { current: "blocks" }, leftSideBarVisible: true } })}>Add the first section</button>
        </div>
      )}
    </>
  );
}

/** Puck removes the chosen section on Delete and Backspace. Someone who thinks the cursor is in a text would lose it, so only the button removes. */
function keepSection(event) {
  if (event.key !== "Delete" && event.key !== "Backspace") return;
  const at = event.composedPath()[0];
  if (!at?.isContentEditable && !/^(INPUT|TEXTAREA|SELECT)$/.test(at?.tagName)) event.stopPropagation();
}

/** The page is a document of its own, so the colours of this person's admin area are handed to it. */
export function FrameColours({ children, document: inside }) {
  useEffect(() => {
    const own = document.querySelector(".ed"), root = inside?.documentElement;
    if (!own || !root) return;
    // The page is always light, so the light shade of the colour is used there, also at night.
    const colour = getComputedStyle(own).getPropertyValue("--d-brand").trim(), side = getComputedStyle(own).getPropertyValue("--a-side").trim();
    const set = { "--ed-brand": colour, "--ed-side": side, "--puck-color-selection-border": colour, "--puck-color-selection-bg": "transparent", "--puck-color-line-placeholder": colour, "--puck-color-focus-ring": colour, "--puck-color-interactive": colour };
    for (const [name, value] of Object.entries(set)) root.style.setProperty(name, value);
  }, [inside]);
  useEffect(() => {
    const windows = [window, inside?.defaultView].filter(Boolean);
    for (const w of windows) w.addEventListener("keydown", keepSection, true);
    document.querySelector('.ed [class*="zoomSelect"]')?.setAttribute("aria-label", "Zoom");
    return () => { for (const w of windows) w.removeEventListener("keydown", keepSection, true); };
  }, [inside]);
  return children;
}
