"use client";

import "@puckeditor/core/puck.css";
import "@/components/blocks/blocks.css";
import { ActionBar, Puck } from "@puckeditor/core";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { publishNow, saveDraft } from "@/app/admin/(panel)/pages/actions";
import { publishSection, saveSectionDraft } from "@/app/admin/(panel)/sections/actions";
import { BLOCKS, CATEGORIES } from "@/components/blocks";
import { Hint, Section } from "@/components/blocks/parts";
import { Blocks } from "@/components/blocks/render";
import { initialValues } from "@/lib/blocks/fields";
import { pickEntries } from "@/lib/collections";
import { buttonClass, inputClass } from "./styles";
import { PlaceField } from "./place-field";
import { FreeWindow } from "./free-window";
import { FrameField } from "./frame-field";
import { MapField } from "./map-field";
import { MediaField } from "./media-field";
import { VideoLink } from "./video-link";
import { useAutosave } from "./use-autosave";

const WITH_SLOTS = Object.keys(BLOCKS).filter((type) => BLOCKS[type].topLevel || Object.values(BLOCKS[type].fields).some((f) => f.kind === "slot"));
const RICH_TEXT = { heading: { levels: [3, 4] }, code: false, codeBlock: false, horizontalRule: false };

/** What differs between editing a page and editing a shared section. */
const KINDS = {
  page: { save: saveDraft, publish: publishNow, home: "/admin/pages" },
  section: { save: saveSectionDraft, publish: publishSection, home: "/admin/sections" },
};

const EditorContext = createContext(null);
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

function CampaignPreview(props) {
  const Block = BLOCKS.Campaign.render;
  return <Block {...props} campaign={useContext(SharedContext).campaign} />;
}

function SharedPreview({ section, look, puck }) {
  const { sections, forms, entries, donations, campaign, media } = useContext(SharedContext);
  const found = sections.find((s) => s.id === section?.id);
  return (
    <div className={look.hidden ? "b-is-hidden" : undefined}>
      {found?.content.length ? <Blocks content={found.content} media={media} forms={new Map(forms.map((f) => [f.id, f.form]))} entries={entries} donations={donations} campaign={campaign} nested />
        : <p className="b-section"><Hint puck={puck}>{!section ? "Choose a shared section" : found ? `“${found.name}” is still empty` : "This shared section was removed"}</Hint></p>}
    </div>
  );
}

function ColourField({ label, value, onChange }) {
  return (
    <div className="text-base text-ink">
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="color" value={value || "#1060b0"} onChange={(e) => onChange(e.target.value)} className="h-11 w-14 cursor-pointer rounded border border-edge bg-panel p-1" />{label}</label>
      <p className="text-sm text-dim">{value ? <>{value} <button type="button" className="cursor-pointer text-brand underline" onClick={() => onChange("")}>No colour</button></> : "None. Choose “Own colour” above as well."}</p>
    </div>
  );
}

function FreeButton({ count }) {
  const { openFree } = useContext(EditorContext);
  return (
    <div className="text-base text-ink">
      <button type="button" className={buttonClass} onClick={openFree}>Place photos and videos</button>
      <p className="mt-1 text-sm text-dim">{count ? `${count} placed by hand.` : "Put photos, videos and words anywhere on this section, and drag them to the spot and size you want."}</p>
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
    case "free": return { type: "custom", label, render: () => null };
    case "list": if (f.byHand) return { type: "custom", label, render: function ByHand({ value }) { return <FreeButton count={value?.length ?? 0} />; } };
      return {
      type: "array", label, max: f.max, arrayFields: toFields(f.fields), defaultItemProps: initialValues(f.fields),
      getItemSummary: (item, i) => item.heading || item.title || item.name || item.question || item.label || item.caption || `${label} ${i + 1}`,
    };
    case "place": return { type: "custom", label, render: function Put({ name, value }) { return <PlaceField label={label} name={name} value={value} />; } };
    case "map": return { type: "custom", label, render: function Where({ value, onChange }) { return <MapField label={label} value={value} onChange={onChange} />; } };
    case "colour": return { type: "custom", label, render: function Tint({ value, onChange }) { return <ColourField label={label} value={value} onChange={onChange} />; } };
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
const LIVE = { Form: FormPreview, Entries: EntriesPreview, Donate: DonatePreview, Campaign: CampaignPreview };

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

/** The small bar on a chosen section. */
function SectionBar({ label, children, parentAction }) {
  const { openFree } = useContext(EditorContext);
  return (
    <ActionBar>
      <ActionBar.Group>{parentAction}{label && <ActionBar.Label label={label} />}</ActionBar.Group>
      <ActionBar.Group><ActionBar.Action label="Place photos, videos and words anywhere" onClick={openFree}><span style={{ whiteSpace: "nowrap", fontSize: 13, padding: "0 4px" }}>＋ Photo or video</span></ActionBar.Action>{children}</ActionBar.Group>
    </ActionBar>
  );
}

function Actions() {
  const { free, closeFree, id, home, status, publish, publishing, mayPublish } = useContext(EditorContext);
  return (
    <div className="flex flex-wrap items-center gap-3 text-base text-ink">
      <span role="status" className={`max-w-md text-sm ${status.bad ? "font-semibold text-bad" : ""}`}>{status.text}</span>
      <a href={`${home}/${id}/preview`} target="_blank" rel="noreferrer" className="adm-btn adm-btn-ghost">Preview</a>
      <a href={home} className="adm-btn adm-btn-ghost">Leave</a>
      {mayPublish && <button type="button" className={buttonClass} disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</button>}
      <FreeWindow open={free} shared={useContext(SharedContext)} onClose={closeFree} />
    </div>
  );
}

const overrides = { headerActions: Actions, actionBar: SectionBar };

/** The visual editor. Saves the draft by itself shortly after each change. */
export function PageEditor({ page, mayPublish, kind = "page", shared }) {
  const actions = KINDS[kind];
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
    <EditorContext value={{ id: page.id, home: actions.home, status, publish, publishing, mayPublish, free, openFree, closeFree }}>
      <SharedContext value={shared ?? EMPTY}>
        <div className="contents" data-mode="light">
          <Puck config={CONFIGS[kind]} data={page.data} onChange={edited} overrides={overrides} viewports={VIEWPORTS} headerTitle={page.title} headerPath={page.path} height="100%" />
        </div>
      </SharedContext>
    </EditorContext>
  );
}
