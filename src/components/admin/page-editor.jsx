"use client";

import "@puckeditor/core/puck.css";
import "@/components/blocks/blocks.css";
import { Puck } from "@puckeditor/core";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { publishNow, saveDraft } from "@/app/admin/(panel)/pages/actions";
import { publishSection, saveSectionDraft } from "@/app/admin/(panel)/sections/actions";
import { BLOCKS, CATEGORIES } from "@/components/blocks";
import { Hint, Section } from "@/components/blocks/parts";
import { Blocks } from "@/components/blocks/render";
import { initialValues } from "@/lib/blocks/fields";
import { buttonClass, inputClass } from "./fields";
import { MediaField } from "./media-field";

const WITH_SLOTS = Object.keys(BLOCKS).filter((type) => BLOCKS[type].topLevel || Object.values(BLOCKS[type].fields).some((f) => f.kind === "slot"));
const RICH_TEXT = { heading: { levels: [3, 4] }, code: false, codeBlock: false, horizontalRule: false, strike: false, underline: false, textAlign: false };

/** What differs between editing a page and editing a shared section. */
const KINDS = {
  page: { save: saveDraft, publish: publishNow, home: "/admin/pages" },
  section: { save: saveSectionDraft, publish: publishSection, home: "/admin/sections" },
};

const EMPTY = { sections: [], forms: [], media: new Map() };
const SharedContext = createContext(EMPTY);

/** Chooses a shared section or a form from a list. */
function PickField({ kind, label, value, onChange }) {
  const isForm = kind === "form";
  const { sections: allSections, forms } = useContext(SharedContext);
  const sections = isForm ? forms : allSections;
  const home = isForm ? "/admin/forms" : "/admin/sections";
  return (
    <div className="text-base text-slate-900">
      <label className="text-sm font-semibold">{label}
        <select className={`${inputClass} font-normal`} value={value?.id ?? ""} onChange={(e) => { const s = sections.find((x) => x.id === e.target.value); onChange(s ? { id: s.id, name: s.name } : null); }}>
          <option value="">Choose one</option>
          {value && !sections.some((s) => s.id === value.id) && <option value={value.id}>{value.name} (removed)</option>}
          {sections.map((s) => <option key={s.id} value={s.id}>{s.name}{!s.live && " (not published yet)"}</option>)}
        </select>
      </label>
      <p className="mt-2 text-sm">{value && <><a href={isForm ? `${home}/${value.id}` : `${home}/${value.id}/edit`} target="_blank" rel="noreferrer" className="text-blue-800 underline">Edit this {isForm ? "form" : "section"}</a>. It changes on every page that shows it.</>}
        {!sections.length && <>There are none yet. <a href={home} target="_blank" rel="noreferrer" className="text-blue-800 underline">Make the first one</a>, then reload this page.</>}</p>
    </div>
  );
}

function FormPreview({ form, ...props }) {
  const found = useContext(SharedContext).forms.find((f) => f.id === form?.id);
  const Block = BLOCKS.Form.render;
  return <Block {...props} form={found?.form ?? null} />;
}

function SharedPreview({ section, look, puck }) {
  const { sections, forms, media } = useContext(SharedContext);
  const found = sections.find((s) => s.id === section?.id);
  return (
    <div className={look.hidden ? "b-is-hidden" : undefined}>
      {found?.content.length ? <Blocks content={found.content} media={media} forms={new Map(forms.map((f) => [f.id, f.form]))} nested />
        : <p className="b-section"><Hint puck={puck}>{!section ? "Choose a shared section" : found ? `“${found.name}” is still empty` : "This shared section was removed"}</Hint></p>}
    </div>
  );
}

function toField(f) {
  const { label } = f;
  switch (f.kind) {
    case "text": return { type: "text", label };
    case "link": return { type: "text", label, placeholder: f.video ? "https://youtu.be/…" : "/about or https://…" };
    case "longText": return { type: "textarea", label };
    case "richText": return { type: "richtext", label, options: RICH_TEXT };
    case "choice": return { type: "select", label, options: Object.entries(f.options).map(([value, text]) => ({ value, label: text })) };
    case "toggle": return { type: "radio", label, options: [{ label: "No", value: false }, { label: "Yes", value: true }] };
    case "shared": case "form": return { type: "custom", label, render: function Pick({ value, onChange }) { return <PickField kind={f.kind} label={label} value={value} onChange={onChange} />; } };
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

const configFor = (allowed) => ({
  root: { fields: {}, render: ({ children }) => <div className="site">{children}</div> },
  categories: Object.fromEntries(Object.entries(CATEGORIES).map(([key, title]) => [
    key, { title, components: allowed.filter((type) => BLOCKS[type].category === key) },
  ])),
  components: Object.fromEntries(allowed.map((type) => {
    const block = BLOCKS[type];
    const Block = type === "Form" ? FormPreview : block.render;
    return [type, {
      label: block.label, fields: toFields(block.fields), defaultProps: block.initial,
      render: block.topLevel ? SharedPreview : (props) => <Section look={props.look} puck={props.puck}><Block {...props} /></Section>,
    }];
  })),
});

const CONFIGS = {
  page: configFor(Object.keys(BLOCKS)),
  section: configFor(Object.keys(BLOCKS).filter((type) => !BLOCKS[type].topLevel)),
};

const VIEWPORTS = [
  { width: 360, height: "auto", label: "Phone", icon: "Smartphone" },
  { width: 768, height: "auto", label: "Tablet", icon: "Tablet" },
  { width: 1280, height: "auto", label: "Computer", icon: "Monitor" },
];

const EditorContext = createContext(null);

function Actions() {
  const { id, home, status, publish, publishing, mayPublish } = useContext(EditorContext);
  return (
    <div className="flex flex-wrap items-center gap-3 text-base text-slate-900">
      <span role="status" className={`max-w-md text-sm ${status.bad ? "font-semibold text-red-800" : ""}`}>{status.text}</span>
      <a href={`${home}/${id}/preview`} target="_blank" rel="noreferrer" className="py-2 text-blue-800 underline">Preview</a>
      <a href={home} className="py-2 text-blue-800 underline">Leave</a>
      {mayPublish && <button type="button" className={buttonClass} disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</button>}
    </div>
  );
}

const overrides = { headerActions: Actions };

/** The visual editor. Saves the draft by itself shortly after each change. */
export function PageEditor({ page, mayPublish, kind = "page", shared }) {
  const actions = KINDS[kind];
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
    w.running = actions.save({ id: page.id, data: w.latest, base: w.base }).catch(() => null);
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
      const result = await actions.publish({ id: page.id }).catch(() => ({ ok: false, message: "Not published. Check your connection and try again." }));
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
    <EditorContext value={{ id: page.id, home: actions.home, status, publish, publishing, mayPublish }}>
      <SharedContext value={shared ?? EMPTY}>
        <Puck config={CONFIGS[kind]} data={page.data} onChange={change} overrides={overrides} viewports={VIEWPORTS} headerTitle={page.title} headerPath={page.path} height="100%" />
      </SharedContext>
    </EditorContext>
  );
}
