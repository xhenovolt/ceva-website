"use client";

import { useGetPuck } from "@puckeditor/core";
import { useContext } from "react";
import { FreeWindow } from "../free-window";
import { Icon } from "../icons";
import { EditorContext, SharedContext, usePuck } from "./context";

/** The top of the editor: where you are, whether your work is safe, and what to do with it. */
export function TopBar() {
  const { free, closeFree, id, title, path, home, back, status, publish, publishing, mayPublish } = useContext(EditorContext);
  const get = useGetPuck();
  const past = usePuck((s) => s.history.hasPast), future = usePuck((s) => s.history.hasFuture);
  const open = usePuck((s) => s.appState.ui.leftSideBarVisible || s.appState.ui.rightSideBarVisible);
  return (
    <header className="ed-top">
      <a href={home} className="ed-round" aria-label={`Leave: ${back}`} title={back}><Icon name="back" /></a>
      <div className="ed-name"><h1>{title}</h1>{path && <span>{path}</span>}</div>
      <p role="status" className="ed-saved" data-bad={status.bad || undefined}><Icon name={status.bad ? "close" : status.text === "Saving…" ? "activity" : "check"} className="size-4" /><span>{status.text}</span></p>
      <div className="ed-tools">
        <button type="button" className="ed-round" aria-label="Undo" title="Undo (Ctrl Z)" disabled={!past} onClick={() => get().history.back()}><Icon name="undo" /></button>
        <button type="button" className="ed-round" aria-label="Do it again" title="Do it again (Ctrl Y)" disabled={!future} onClick={() => get().history.forward()}><Icon name="redo" /></button>
        <button type="button" className="ed-round ed-wide" aria-label="Only the page" title={open ? "Show only the page" : "Show the panels"} aria-pressed={!open} onClick={() => get().dispatch({ type: "setUi", ui: { leftSideBarVisible: !open, rightSideBarVisible: !open } })}><Icon name="side" /></button>
        <a href={`${home}/${id}/preview`} target="_blank" rel="noreferrer" className="ed-preview" aria-label="Preview, in a new tab"><Icon name="eye" /><span>Preview</span></a>
        {mayPublish && <button type="button" className="adm-btn adm-btn-main" disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</button>}
      </div>
      <FreeWindow open={free} shared={useContext(SharedContext)} onClose={closeFree} />
    </header>
  );
}
