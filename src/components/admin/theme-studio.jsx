"use client";

import { useEffect, useRef, useState } from "react";
import { deleteLook, publishTheme, saveLook } from "@/app/admin/(editor)/theme/actions";
import { COLOR_LABELS, contrastWarnings, FONT_LABELS, FONTS, PRESETS, themeSchema, themeToCss } from "@/lib/theme";
import { attempt, HistoryList, StudioBar, useUnsaved } from "./studio";
import { inputClass, quietButton } from "./styles";

const CHOICES = {
  button: ["Buttons", { solid: "Filled", outline: "Outlined", pill: "Filled, fully rounded" }],
  shadow: ["Shadow on cards", { none: "None", soft: "Soft", strong: "Strong" }],
  header: ["Top of the page", { classic: "Logo left, menu right", centered: "Logo above the menu", compact: "Slim" }],
  footer: ["Bottom of the page", { columns: "Columns", simple: "Simple, centred" }],
};
const SLIDERS = {
  textScale: ["Text size", 0.9, 1.25, 0.05, (v) => `${Math.round(v * 100)}%`],
  radius: ["Rounded corners", 0, 2, 0.125, (v) => (v ? `${Math.round(v * 16)} pixels` : "Square")],
  spacing: ["Space between sections", 0.75, 1.5, 0.05, (v) => `${Math.round(v * 100)}%`],
};
const DEVICES = { Phone: 360, Tablet: 768, Computer: 1280 };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function Group({ title, open, children }) {
  return (
    <details open={open} className="border-b border-slate-300 py-3">
      <summary className="cursor-pointer py-1 text-lg font-bold">{title}</summary>
      <div className="space-y-4 pt-3">{children}</div>
    </details>
  );
}

function Swatches({ colors }) {
  return (
    <span aria-hidden="true" className="flex overflow-hidden rounded border border-slate-400">
      {["background", "primary", "donate", "accent"].map((name) => <span key={name} className="h-6 w-6" style={{ background: colors[name] }} />)}
    </span>
  );
}

function ColorField({ name, value, onChange }) {
  const [typed, setTyped] = useState(null);
  const bad = typed !== null && !/^#[0-9a-f]{6}$/i.test(typed);
  function type(text) {
    const hex = text.trim();
    setTyped(text);
    if (/^#[0-9a-f]{6}$/i.test(hex)) { onChange(hex.toUpperCase()); setTyped(null); }
  }
  return (
    <div className="flex items-center gap-3">
      <input suppressHydrationWarning type="color" aria-label={COLOR_LABELS[name]} value={value.toLowerCase()} onChange={(e) => { setTyped(null); onChange(e.target.value.toUpperCase()); }} className="h-11 w-12 shrink-0 cursor-pointer rounded border border-slate-400 bg-white p-1" />
      <span className="flex-1">{COLOR_LABELS[name]}{bad && <span className="block text-sm text-red-800">Use a code like #1060B0</span>}</span>
      <input suppressHydrationWarning type="text" aria-label={`${COLOR_LABELS[name]}, colour code`} aria-invalid={bad || undefined} value={typed ?? value} onChange={(e) => type(e.target.value)} onBlur={() => setTyped(null)} maxLength={7} spellCheck={false} className="w-24 rounded border border-slate-400 bg-white px-2 py-2 font-mono text-sm" />
    </div>
  );
}

/** Shows the real website, with the look being edited laid over it. */
function Preview({ tokens, pages }) {
  const box = useRef(null);
  const frame = useRef(null);
  const [device, setDevice] = useState("Computer");
  const [path, setPath] = useState("/");
  const [size, setSize] = useState({ width: 800, height: 600 });

  function apply() {
    const doc = frame.current?.contentDocument;
    if (!doc?.head) return;
    let style = doc.getElementById("studio-look");
    if (!style) {
      style = doc.createElement("style");
      style.id = "studio-look";
      doc.head.append(style);
    }
    style.textContent = themeToCss(tokens, ":root:root");
    doc.querySelector(".s-header")?.setAttribute("data-look", tokens.header);
    doc.querySelector(".s-footer")?.setAttribute("data-look", tokens.footer);
  }

  useEffect(apply);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const width = DEVICES[device];
  const scale = Math.min(1, size.width / width);
  return (
    <section aria-label="Preview" className="flex min-h-[36rem] flex-col gap-3 bg-slate-200 p-4 lg:min-h-0">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">Page
          <select suppressHydrationWarning value={path} onChange={(e) => setPath(e.target.value)} className="min-h-11 max-w-56 rounded border border-slate-500 bg-white px-2">
            {pages.map((page) => <option key={page.path} value={page.path}>{page.title}</option>)}
          </select>
        </label>
        <span role="group" aria-label="Screen size" className="flex gap-2">
          {Object.keys(DEVICES).map((name) => <button key={name} type="button" aria-pressed={device === name} onClick={() => setDevice(name)} className={quietButton}>{name}</button>)}
        </span>
      </div>
      <div ref={box} className="relative flex-1 overflow-hidden">
        <iframe ref={frame} title="The website with this look" src={path} onLoad={apply} className="absolute top-0 origin-top-left bg-white shadow-lg" style={{ width, height: size.height / scale, left: Math.max(0, (size.width - width * scale) / 2), transform: `scale(${scale})` }} />
      </div>
    </section>
  );
}

export function ThemeStudio({ work, pages }) {
  const [live, setLive] = useState({ tokens: work.tokens, base: work.base });
  const [tokens, setTokens] = useState(work.tokens);
  const [saved, setSaved] = useState(work.saved);
  const [name, setName] = useState("");
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const dirty = !same(tokens, live.tokens);
  useUnsaved(dirty);

  const change = (part) => { setTokens((now) => ({ ...now, ...part })); setState(null); };
  // Reading through the schema puts the settings in one order, so comparing is safe.
  const open = (look) => { setTokens(themeSchema.parse(look)); setState(null); };
  const warnings = contrastWarnings(tokens.colors, tokens.button);

  async function run(work_) {
    setBusy(true);
    const result = await attempt(work_);
    setState(result);
    setBusy(false);
    return result;
  }
  async function publish() {
    const result = await run(publishTheme({ tokens, base: live.base }));
    if (result.ok) setLive({ tokens, base: result.base });
  }
  async function save(event) {
    event.preventDefault();
    const result = await run(saveLook({ name, tokens }));
    if (!result.ok) return;
    setSaved((all) => [...all.filter((s) => s.id !== result.look.id), result.look].sort((a, b) => a.name.localeCompare(b.name)));
    setName("");
  }
  async function remove(look) {
    if (!window.confirm(`Delete the saved look “${look.name}”? This cannot be undone. The website does not change.`)) return;
    const result = await run(deleteLook({ id: look.id }));
    if (result.ok) setSaved((all) => all.filter((s) => s.id !== look.id));
  }

  const looks = [...Object.entries(PRESETS).map(([id, preset]) => ({ id, ...preset, builtIn: true })), ...saved];
  return (
    <div className="flex min-h-full flex-col lg:h-full">
      <StudioBar title="Theme" dirty={dirty} busy={busy} onPublish={publish} state={state}>
        <button type="button" className={quietButton} disabled={!dirty} onClick={() => open(live.tokens)}>Undo changes</button>
      </StudioBar>
      <div className="flex-1 lg:grid lg:min-h-0 lg:grid-cols-[24rem_1fr]">
        <div className="px-4 pb-8 lg:overflow-y-auto">
          <div role="status" aria-live="polite">
            {warnings.length > 0 && (
              <div className="mt-4 border-l-4 border-amber-600 bg-amber-50 px-3 py-2 text-amber-950">
                <p className="font-semibold">Hard to read</p>
                <ul className="list-disc pl-5">{warnings.map((w) => <li key={w.label}>{w.label}: {w.ratio} to 1</li>)}</ul>
                <p className="mt-1 text-sm">Aim for at least 4.5 to 1 by making one colour darker or lighter.</p>
              </div>
            )}
          </div>
          <Group title="Start from a look" open>
            <ul className="space-y-2">
              {looks.map((look) => (
                <li key={look.id} className="flex items-center gap-2">
                  <button type="button" aria-pressed={same(themeSchema.parse(look.tokens), tokens)} onClick={() => open(look.tokens)} className={`${quietButton} flex flex-1 items-center justify-between gap-3 text-left`}>{look.name}<Swatches colors={look.tokens.colors} /></button>
                  {!look.builtIn && <button type="button" className="min-h-11 px-2 text-red-800 underline" onClick={() => remove(look)} aria-label={`Delete ${look.name}`}>Delete</button>}
                </li>
              ))}
            </ul>
          </Group>
          <Group title="Colours" open>
            {Object.keys(COLOR_LABELS).map((key) => <ColorField key={key} name={key} value={tokens.colors[key]} onChange={(value) => change({ colors: { ...tokens.colors, [key]: value } })} />)}
          </Group>
          <Group title="Fonts and text">
            {[["headingFont", "Headings"], ["bodyFont", "Text"]].map(([key, label]) => (
              <fieldset key={key}>
                <legend className="mb-2 font-semibold">{label}</legend>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(FONT_LABELS).map(([font, words]) => <button key={font} type="button" aria-pressed={tokens[key] === font} onClick={() => change({ [key]: font })} className={`${quietButton} text-left text-lg`} style={{ fontFamily: FONTS[font] }}>{words}</button>)}
                </div>
              </fieldset>
            ))}
            <p className="text-sm text-slate-600">These fonts are already on people’s devices, so pages open fast. They can look slightly different on each device.</p>
          </Group>
          <Group title="Shape and layout">
            {Object.entries(SLIDERS).map(([key, [label, min, max, step, show]]) => (
              <label key={key} className="block font-semibold">{label}: <span className="font-normal">{show(tokens[key])}</span>
                <input suppressHydrationWarning type="range" min={min} max={max} step={step} value={tokens[key]} aria-valuetext={show(tokens[key])} onChange={(e) => change({ [key]: Number(e.target.value) })} className="mt-1 block h-8 w-full accent-blue-800" />
              </label>
            ))}
            {Object.entries(CHOICES).map(([key, [label, options]]) => (
              <label key={key} className="block font-semibold">{label}
                <select suppressHydrationWarning value={tokens[key]} onChange={(e) => change({ [key]: e.target.value })} className={`${inputClass} font-normal`}>
                  {Object.entries(options).map(([value, words]) => <option key={value} value={value}>{words}</option>)}
                </select>
              </label>
            ))}
          </Group>
          <Group title="Save for later">
            <form onSubmit={save} className="space-y-3">
              <label className="block font-semibold">Name of this look
                <input suppressHydrationWarning value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} className={`${inputClass} font-normal`} />
              </label>
              <p className="text-sm text-slate-600">Saving does not change the website. Using the same name again replaces the saved look.</p>
              <button className={quietButton} disabled={busy}>Save look</button>
            </form>
          </Group>
          <Group title="Published before"><HistoryList history={work.history} onOpen={open} /></Group>
        </div>
        <Preview tokens={tokens} pages={pages} />
      </div>
    </div>
  );
}
