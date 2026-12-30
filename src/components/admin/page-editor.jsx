"use client";

import "@puckeditor/core/puck.css";
import "@/components/blocks/blocks.css";
import { Puck } from "@puckeditor/core";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { publishNow, saveDraft } from "@/app/admin/(panel)/pages/actions";
import { BLOCKS, CATEGORIES } from "@/components/blocks";
import { Section } from "@/components/blocks/parts";
import { initialValues } from "@/lib/blocks/fields";
import { buttonClass } from "./fields";
import { MediaField } from "./media-field";

const WITH_SLOTS = Object.keys(BLOCKS).filter((type) => Object.values(BLOCKS[type].fields).some((f) => f.kind === "slot"));
const RICH_TEXT = { heading: { levels: [3, 4] }, code: false, codeBlock: false, horizontalRule: false, strike: false, underline: false, textAlign: false };

function toField(f) {
  const { label } = f;
  switch (f.kind) {
    case "text": return { type: "text", label };
    case "link": return { type: "text", label, placeholder: f.video ? "https://youtu.be/…" : "/about or https://…" };
    case "longText": return { type: "textarea", label };
    case "richText": return { type: "richtext", label, options: RICH_TEXT };
    case "choice": return { type: "select", label, options: Object.entries(f.options).map(([value, text]) => ({ value, label: text })) };
    case "toggle": return { type: "radio", label, options: [{ label: "No", value: false }, { label: "Yes", value: true }] };
    case "group": return { type: "object", label, objectFields: toFields(f.fields) };
    case "slot": return { type: "slot", label, disallow: WITH_SLOTS };
    case "list": return {
      type: "array", label, max: f.max, arrayFields: toFields(f.fields), defaultItemProps: initialValues(f.fields),
      getItemSummary: (item, i) => item.heading || item.title || item.name || item.question || item.label || item.caption || `${label} ${i + 1}`,
    };
    case "image": case "file": return {
      type: "custom", label,
      render: function Pick({ value, onChange }) { return <MediaField kind={f.kind} label={label} value={value} onChange={onChange} />; },
    };
    default: throw new Error(`Unknown field kind: ${f.kind}`);
  }
}

const toFields = (fields) => Object.fromEntries(Object.entries(fields).map(([name, f]) => [name, toField(f)]));

const config = {
  root: { fields: {}, render: ({ children }) => <div className="site">{children}</div> },
  categories: Object.fromEntries(Object.entries(CATEGORIES).map(([key, title]) => [
    key, { title, components: Object.keys(BLOCKS).filter((type) => BLOCKS[type].category === key) },
  ])),
  components: Object.fromEntries(Object.entries(BLOCKS).map(([type, block]) => {
    const Block = block.render;
    return [type, {
      label: block.label, fields: toFields(block.fields), defaultProps: block.initial,
      render: (props) => <Section look={props.look} puck={props.puck}><Block {...props} /></Section>,
    }];
  })),
};

const VIEWPORTS = [
  { width: 360, height: "auto", label: "Phone", icon: "Smartphone" },
  { width: 768, height: "auto", label: "Tablet", icon: "Tablet" },
  { width: 1280, height: "auto", label: "Computer", icon: "Monitor" },
];

const EditorContext = createContext(null);

function Actions() {
  const { id, status, publish, publishing, mayPublish } = useContext(EditorContext);
  return (
    <div className="flex flex-wrap items-center gap-3 text-base text-slate-900">
      <span role="status" className={`max-w-md text-sm ${status.bad ? "font-semibold text-red-800" : ""}`}>{status.text}</span>
      <a href={`/admin/pages/${id}/preview`} target="_blank" rel="noreferrer" className="py-2 text-blue-800 underline">Preview</a>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load lets the browser warn about unsaved work */}
      <a href="/admin/pages" className="py-2 text-blue-800 underline">Leave</a>
      {mayPublish && <button type="button" className={buttonClass} disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</button>}
    </div>
  );
}

const overrides = { headerActions: Actions };

/** The visual editor. Saves the draft by itself shortly after each change. */
export function PageEditor({ page, mayPublish }) {
  const [status, setStatus] = useState({ text: "All changes saved" });
  const [publishing, setPublishing] = useState(false);
  const work = useRef({ base: page.base, latest: page.data, dirty: false, stopped: false, timer: null, running: null });

  async function flush() {
    const w = work.current;
    clearTimeout(w.timer);
    if (w.running) await w.running;
    if (!w.dirty || w.stopped) return !w.stopped;
    w.dirty = false;
    setStatus({ text: "Saving…" });
    w.running = saveDraft({ id: page.id, data: w.latest, base: w.base }).catch(() => null);
    const result = await w.running;
    w.running = null;
    if (result?.ok) {
      w.base = result.base;
      if (!w.dirty) setStatus({ text: result.message });
      return true;
    }
    w.dirty = true;
    if (result) {
      // Someone else's version, or data the server refuses: trying again would not help.
      w.stopped = /Reload/.test(result.message);
      setStatus({ text: result.message, bad: true });
    } else {
      setStatus({ text: "Not saved. Trying again in a few seconds.", bad: true });
      w.timer = setTimeout(flush, 5000);
    }
    return false;
  }

  function change(data) {
    const w = work.current;
    if (JSON.stringify(data.content) === JSON.stringify(w.latest.content)) return;
    w.latest = data;
    w.dirty = true;
    if (w.stopped) return;
    clearTimeout(w.timer);
    w.timer = setTimeout(flush, 1500);
  }

  async function publish() {
    setPublishing(true);
    if (await flush()) {
      const result = await publishNow({ id: page.id }).catch(() => ({ ok: false, message: "Not published. Check your connection and try again." }));
      if (result.ok) work.current.base = result.base;
      setStatus({ text: result.message, bad: !result.ok });
    }
    setPublishing(false);
  }

  useEffect(() => {
    const w = work.current;
    const warn = (event) => { if (w.dirty || w.running) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); clearTimeout(w.timer); };
  }, []);

  return (
    <EditorContext value={{ id: page.id, status, publish, publishing, mayPublish }}>
      <Puck config={config} data={page.data} onChange={change} overrides={overrides} viewports={VIEWPORTS} headerTitle={page.title} headerPath={page.path} height="100%" />
    </EditorContext>
  );
}
