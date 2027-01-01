"use client";

import "@puckeditor/core/puck.css";
import "@/components/blocks/blocks.css";
import { Puck } from "@puckeditor/core";
import { createContext, useContext, useRef } from "react";
import { publishNow, saveDraft } from "@/app/admin/(panel)/pages/actions";
import { publishSection, saveSectionDraft } from "@/app/admin/(panel)/sections/actions";
import { BLOCKS, CATEGORIES } from "@/components/blocks";
import { Hint, Section } from "@/components/blocks/parts";
import { Blocks } from "@/components/blocks/render";
import { initialValues } from "@/lib/blocks/fields";
import { pickEntries } from "@/lib/collections";
import { buttonClass, inputClass } from "./styles";
import { PlaceField } from "./place-field";
import { FrameField } from "./frame-field";
import { MediaField } from "./media-field";
import { VideoLink } from "./video-link";
import { useAutosave } from "./use-autosave";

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
    <div className="text-base text-ink">
      <label className="text-sm font-semibold">{label}
        <select className={`${inputClass} font-normal`} value={value?.id ?? ""} onChange={(e) => { const s = sections.find((x) => x.id === e.target.value); onChange(s ? { id: s.id, name: s.name } : null); }}>
          <option value="">Choose one</option>
          {value && !sections.some((s) => s.id === value.id) && <option value={value.id}>{value.name} (removed)</option>}
          {sections.map((s) => <option key={s.id} value={s.id}>{s.name}{!s.live && " (not published yet)"}</option>)}
        </select>
      </label>
      <p className="mt-2 text-sm">{value && <><a href={isForm ? `${home}/${value.id}` : `${home}/${value.id}/edit`} target="_blank" rel="noreferrer" className="text-brand underline">Edit this {isForm ? "form" : "section"}</a>. It changes on every page that shows it.</>}
        {!sections.length && <>There are none yet. <a href={home} target="_blank" rel="noreferrer" className="text-brand underline">Make the first one</a>, then reload this page.</>}</p>
    </div>
  );
}

function FormPreview({ form, ...props }) {
  const found = useContext(SharedContext).forms.find((f) => f.id === form?.id);
  const Block = BLOCKS.Form.render;
  return <Block {...props} form={found?.form ?? null} />;
}

function EntriesPreview(props) {
  const { entries, media } = useContext(SharedContext);
  const Block = BLOCKS.Entries.render;
  return <Block {...props} items={pickEntries(props, entries, media)} />;
}

function DonatePreview(props) {
  const Block = BLOCKS.Donate.render;
  return <Block {...props} methods={useContext(SharedContext).donations} />;
}

function SharedPreview({ section, look, puck }) {
  const { sections, forms, entries, donations, media } = useContext(SharedContext);
  const found = sections.find((s) => s.id === section?.id);
  return (
    <div className={look.hidden ? "b-is-hidden" : undefined}>
      {found?.content.length ? <Blocks content={found.content} media={media} forms={new Map(forms.map((f) => [f.id, f.form]))} entries={entries} donations={donations} nested />
        : <p className="b-section"><Hint puck={puck}>{!section ? "Choose a shared section" : found ? `“${found.name}” is still empty` : "This shared section was removed"}</Hint></p>}
    </div>
  );
}

function toField(f) {
  const { label } = f;
  switch (f.kind) {
    case "text": return { type: "text", label };
    case "link": if (f.video) return { type: "custom", label, render: function Address({ value, onChange }) { return <VideoLink label={label} value={value} onChange={onChange} />; } };
      return { type: "text", label, placeholder: "/about or https://…" };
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
    case "place": return { type: "custom", label, render: function Put({ name, value }) { return <PlaceField label={label} name={name} value={value} />; } };
    case "percent": return { type: "custom", label, render: function Amount({ value, onChange }) {
      return <label className="block text-sm font-semibold text-ink">{label}: {value}%<input type="range" min={0} max={100} step={5} value={value} onChange={(e) => onChange(Number(e.target.value))} className="block h-11 w-full cursor-pointer accent-brand" /></label>;
    } };
    case "frame": return { type: "custom", label, render: function Fit({ value, onChange }) { return <FrameField label={label} value={value} onChange={onChange} />; } };
    case "image": case "video": case "file": return {
      type: "custom", label,
      render: function Pick({ value, onChange }) { return <MediaField kind={f.kind} label={label} value={value} onChange={onChange} />; },
    };
    default: throw new Error(`Unknown field kind: ${f.kind}`);
  }
}

const toFields = (fields) => Object.fromEntries(Object.entries(fields).map(([name, f]) => [name, toField(f)]));

/** Blocks that show something kept elsewhere. */
const LIVE = { Form: FormPreview, Entries: EntriesPreview, Donate: DonatePreview };

const configFor = (allowed) => ({
  root: { fields: {}, render: ({ children }) => <div className="site">{children}</div> },
  categories: Object.fromEntries(Object.entries(CATEGORIES).map(([key, title]) => [
    key, { title, components: allowed.filter((type) => BLOCKS[type].category === key) },
  ])),
  components: Object.fromEntries(allowed.map((type) => {
    const block = BLOCKS[type];
    const Block = LIVE[type] ?? block.render;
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
    <div className="flex flex-wrap items-center gap-3 text-base text-ink">
      <span role="status" className={`max-w-md text-sm ${status.bad ? "font-semibold text-bad" : ""}`}>{status.text}</span>
      <a href={`${home}/${id}/preview`} target="_blank" rel="noreferrer" className="adm-btn adm-btn-ghost">Preview</a>
      <a href={home} className="adm-btn adm-btn-ghost">Leave</a>
      {mayPublish && <button type="button" className={buttonClass} disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</button>}
    </div>
  );
}

const overrides = { headerActions: Actions };

/** The visual editor. Saves the draft by itself shortly after each change. */
export function PageEditor({ page, mayPublish, kind = "page", shared }) {
  const actions = KINDS[kind];
  const latest = useRef(page.data.content);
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
    <EditorContext value={{ id: page.id, home: actions.home, status, publish, publishing, mayPublish }}>
      <SharedContext value={shared ?? EMPTY}>
        <div className="contents" data-mode="light">
          <Puck config={CONFIGS[kind]} data={page.data} onChange={edited} overrides={overrides} viewports={VIEWPORTS} headerTitle={page.title} headerPath={page.path} height="100%" />
        </div>
      </SharedContext>
    </EditorContext>
  );
}
