"use client";

import "@puckeditor/core/puck.css";
import "@/components/blocks/blocks.css";
import "./editor/editor.css";
import { fieldsPlugin, Puck } from "@puckeditor/core";
import { useCallback, useRef, useState } from "react";
import { publishNow, saveDraft } from "@/app/admin/(panel)/pages/actions";
import { publishSection, saveSectionDraft } from "@/app/admin/(panel)/sections/actions";
import { SectionBar, SectionEdge } from "./editor/actions";
import { CONFIGS } from "./editor/config";
import { EditorContext, EMPTY, SharedContext } from "./editor/context";
import { Outline } from "./editor/outline";
import { Picker } from "./editor/picker";
import { Canvas, FrameColours } from "./editor/canvas";
import { Settings } from "./editor/settings";
import { TopBar } from "./editor/top-bar";
import { typing } from "./editor/typed";
import { Icon } from "./icons";
import { useAutosave } from "./use-autosave";

/** What differs between editing a page and editing a shared section. */
const KINDS = {
  page: { save: saveDraft, publish: publishNow, home: "/admin/pages", back: "All pages" },
  section: { save: saveSectionDraft, publish: publishSection, home: "/admin/sections", back: "All shared sections" },
};

const VIEWPORTS = [
  { width: 360, height: "auto", label: "Phone", icon: "Smartphone" },
  { width: 768, height: "auto", label: "Tablet", icon: "Tablet" },
  { width: 1280, height: "auto", label: "Computer", icon: "Monitor" },
];

/** Puck draws the names of its panels as plain boxes. A button inside makes them work with the keyboard; a press anywhere on the box still counts. */
const opener = (name, label) => <button type="button" aria-label={label} className="ed-nav"><Icon name={name} className="size-6" /></button>;

/** The three panels. Their names are Puck's own, so that they take the place of its panels. */
const PLUGINS = [
  { name: "blocks", label: "Add", icon: opener("plus", "Add"), render: Picker },
  { name: "outline", label: "Sections", icon: opener("sections", "Sections"), render: Outline },
  fieldsPlugin({ label: "Settings", icon: opener("settings", "Settings") }),
];
const overrides = { header: TopBar, actionBar: SectionBar, componentOverlay: SectionEdge, fields: Settings, preview: Canvas, iframe: FrameColours };

/** The visual editor. Saves the draft by itself shortly after each change. */
export function PageEditor({ page, mayPublish, kind = "page", shared }) {
  const { home, back, ...actions } = KINDS[kind];
  const latest = useRef(page.data.content);
  const [free, setFree] = useState(false);
  const openFree = useCallback(() => setFree(true), []), closeFree = useCallback(() => setFree(false), []);
  const { status, publishing, change, publish } = useAutosave({
    base: page.base,
    save: (data, base) => actions.save({ id: page.id, data, base }),
    publish: () => actions.publish({ id: page.id }),
  });

  function edited(data) {
    if (JSON.stringify(data.content) === JSON.stringify(latest.current)) return;
    latest.current = data.content;
    change(data);
  }

  return (
    <EditorContext value={{ id: page.id, title: page.title, path: page.path, home, back, status, publish, publishing, mayPublish, free, openFree, closeFree }}>
      <SharedContext value={shared ?? EMPTY}>
        <main className="ed contents">
          <Puck config={CONFIGS[kind]} data={page.data} onChange={edited} overrides={overrides} plugins={PLUGINS} fieldTransforms={typing} viewports={VIEWPORTS} height="100%" />
        </main>
      </SharedContext>
    </EditorContext>
  );
}
