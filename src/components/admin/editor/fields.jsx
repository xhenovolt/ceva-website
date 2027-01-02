"use client";

import { AutoField, FieldLabel } from "@puckeditor/core";
import { useContext, useId } from "react";
import { LOOK_PARTS, matters, TYPED } from "@/lib/blocks/about";
import { initialValues } from "@/lib/blocks/fields";
import { FrameField } from "../frame-field";
import { Icon } from "../icons";
import { MapField } from "../map-field";
import { MediaField } from "../media-field";
import { PlaceField } from "../place-field";
import { buttonClass } from "../styles";
import { VideoLink } from "../video-link";
import { EditorContext } from "./context";
import { PickField } from "./pick-field";
import { WITH_SLOTS } from "./picker";

const RICH_TEXT = { heading: { levels: [3, 4] }, code: false, codeBlock: false, horizontalRule: false };

/** Few and short answers are shown as buttons. More of them go in a list that opens. */
function ChoiceField({ label, options, value, onChange }) {
  const name = useId(), all = Object.entries(options), known = all.some(([key]) => key === String(value));
  if (all.length > 6 || all.some(([, words]) => words.length > 34)) {
    return (
      <label className="ed-label">{label}
        <select className="ed-select" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>{all.map(([key, words]) => <option key={key} value={key}>{words}</option>)}</select>
      </label>
    );
  }
  return (
    <fieldset className="ed-choice">
      <legend className="ed-label">{label}</legend>
      <div>{all.map(([key, words], i) => <label key={key}><input type="radio" name={name} checked={known ? key === String(value) : i === 0} onChange={() => onChange(key)} /><span>{words}</span></label>)}</div>
    </fieldset>
  );
}

/** Backgrounds, each shown in the real colours of the website. */
function GroundField({ label, options, value, onChange }) {
  const name = useId();
  return (
    <fieldset className="ed-grounds">
      <legend className="sr-only">{label}</legend>
      <div>{Object.entries(options).map(([key, words]) => (
        <label key={key}>
          <input type="radio" name={name} checked={key === value} onChange={() => onChange(key)} />
          <span className="site" aria-hidden="true"><span className={["own", "picture"].includes(key) ? `ed-ground-${key}` : `b-bg-${key}`}>Aa</span></span>
          <span>{words}</span>
        </label>
      ))}</div>
    </fieldset>
  );
}

function Switch({ label, value, onChange }) {
  return <label className="ed-switch"><input type="checkbox" role="switch" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} /><span aria-hidden="true" />{label}</label>;
}

function ColourField({ label, value, onChange }) {
  return (
    <div className="text-base text-ink">
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="color" value={value || "#ffffff"} onChange={(e) => onChange(e.target.value)} className="h-11 w-14 cursor-pointer rounded-xl border border-edge bg-panel p-1" />{label}</label>
      <p className="text-sm text-dim">{value ? <>{value} <button type="button" className="cursor-pointer text-brand underline" onClick={() => onChange("")}>No colour</button></> : "None yet. Press the box to choose one."}</p>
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

function LookField({ fields, made, value, onChange }) {
  return LOOK_PARTS.map(([title, names], i) => (
    <details key={title} open={i < 2} className="ed-part">
      <summary>{title}<Icon name="down" className="size-4" /></summary>
      {names.filter((name) => matters(name, value)).map((name) => {
        const set = (next) => onChange({ ...value, [name]: next });
        return (
          <div key={name}>
            {made[name].type === "custom" ? made[name].render({ name: `look.${name}`, value: value[name], onChange: set })
              : <FieldLabel label={fields[name].label}><AutoField field={{ type: made[name].type }} value={value[name]} onChange={set} /></FieldLabel>}
          </div>
        );
      })}
    </details>
  ));
}

const custom = (label, Field, props) => ({ type: "custom", label, render: ({ name, value, onChange }) => <Field label={label} name={name} value={value} onChange={onChange} {...props} /> });

function toField(f, name, type) {
  const { label } = f;
  const typed = TYPED[type]?.split(" ").includes(name) ? { typed: f.required && !f.orVisual ? "always" : "filled" } : undefined;
  switch (f.kind) {
    case "text": return { type: "text", label, metadata: typed };
    case "link": return f.video ? custom(label, VideoLink) : { type: "text", label, placeholder: "/about or https://…" };
    case "longText": return { type: "textarea", label, metadata: typed };
    case "richText": return { type: "richtext", label, options: RICH_TEXT };
    case "choice": return name === "background" ? custom(label, GroundField, { options: f.options }) : custom(label, ChoiceField, { options: f.options });
    case "toggle": return custom(label, Switch);
    case "shared": case "form": return custom(label, PickField, { kind: f.kind });
    case "group": return custom(label, LookField, { fields: f.fields, made: toFields(f.fields, type) });
    case "slot": return { type: "slot", label, disallow: WITH_SLOTS };
    case "free": return { type: "custom", label, render: () => null };
    case "list": if (f.byHand) return { type: "custom", label, render: ({ value }) => <FreeButton count={value?.length ?? 0} /> };
      return {
        type: "array", label, max: f.max, arrayFields: toFields(f.fields, type), defaultItemProps: initialValues(f.fields),
        getItemSummary: (item, i) => item.heading || item.title || item.name || item.question || item.label || item.caption || `${label} ${i + 1}`,
      };
    case "place": return custom(label, PlaceField);
    case "map": return custom(label, MapField);
    case "colour": return custom(label, ColourField);
    case "percent": return { type: "custom", label, render: ({ value, onChange }) => (
      <label className="ed-label">{label}: {value}%<input type="range" min={0} max={100} step={5} value={value} onChange={(e) => onChange(Number(e.target.value))} className="block h-11 w-full cursor-pointer accent-brand" /></label>
    ) };
    case "frame": return custom(label, FrameField);
    case "image": case "video": case "file": return custom(label, MediaField, { kind: f.kind });
    default: throw new Error(`Unknown field kind: ${f.kind}`);
  }
}

export const toFields = (fields, type) => Object.fromEntries(Object.entries(fields).map(([name, f]) => [name, toField(f, name, type)]));
