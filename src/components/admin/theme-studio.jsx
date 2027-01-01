"use client";

import { useEffect, useRef, useState } from "react";
import { deleteLook, publishTheme, saveLook } from "@/app/admin/(editor)/theme/actions";
import { HUES, NEUTRALS, PALETTES } from "@/lib/palettes";
import { COLOR_LABELS, colorsOfPart, contrastWarnings, darkFrom, FONT_LABELS, FONTS, fromPalettes, MIXES, MODES, PARTS, PART_STYLES, partWarnings, PRESETS, readable, stylesFor, themeSchema, themeToCss } from "@/lib/theme";
import { attempt, HistoryList, StudioBar, useUnsaved } from "./studio";
import { inputClass, quietButton } from "./styles";

const CHOICES = {
  button: ["Buttons", { solid: "Filled", outline: "Outlined", pill: "Filled, fully rounded" }],
  titles: ["Section headings", { two: "Last word coloured, with a line", line: "One colour, with a line", plain: "Plain" }],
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
    <details open={open} className="border-b border-line py-3">
      <summary className="cursor-pointer py-1 text-lg font-bold">{title}</summary>
      <div className="space-y-4 pt-3">{children}</div>
    </details>
  );
}

const ROLES = [["main", "Main colour", HUES], ["donate", "Donate colour", HUES], ["accent", "Highlight", HUES], ["neutral", "Greys", NEUTRALS]];
const title = (name) => name[0].toUpperCase() + name.slice(1);
const sameColors = (tokens, made) => same(tokens.colors, made.colors) && same(tokens.dark, made.dark);

/** Every Tailwind palette, ready mixed or one choice at a time. The fonts and shape stay as they are. */
function Palettes({ tokens, onChange }) {
  const [mix, setMix] = useState(() => MIXES.find((m) => sameColors(tokens, fromPalettes(m))) ?? MIXES.find((m) => m.main === "blue"));
  const choose = (next) => { setMix(next); onChange(fromPalettes(next)); };
  const active = sameColors(tokens, fromPalettes(mix));
  return (
    <>
      <ul className="grid grid-cols-2 gap-2">
        {MIXES.map((m) => {
          const { colors } = fromPalettes(m);
          return <li key={m.main}><button type="button" aria-pressed={active && same(m, mix)} onClick={() => choose(m)} className={`${quietButton} flex w-full items-center justify-between gap-2 text-left`}>{title(m.main)}<Swatches colors={colors} names={["primary", "donate", "accent"]} /></button></li>;
        })}
      </ul>
      <p className="font-semibold">Or mix your own</p>
      {ROLES.map(([role, label, names]) => (
        <fieldset key={role}>
          <legend className="mb-1">{label}: {active ? title(mix[role]) : "not from a palette"}</legend>
          <div className="flex flex-wrap gap-1">
            {names.map((name) => (
              <button key={name} type="button" title={title(name)} aria-label={`${label}: ${title(name)}`} aria-pressed={active && mix[role] === name} onClick={() => choose({ ...mix, [role]: name })}
                className="h-9 w-9 cursor-pointer rounded border-2 border-white outline outline-1 outline-line focus-visible:outline-3 focus-visible:outline-brand aria-pressed:outline-3 aria-pressed:outline-ink" style={{ background: PALETTES[name][role === "accent" ? 400 : 600] }} />
            ))}
          </div>
        </fieldset>
      ))}
    </>
  );
}

function Swatches({ colors, names = ["background", "primary", "donate", "accent"] }) {
  return (
    <span aria-hidden="true" className="flex overflow-hidden rounded border border-edge">
      {names.map((name) => <span key={name} className="h-6 w-6" style={{ background: colors[name] }} />)}
    </span>
  );
}

function ColorField({ label, value, onChange }) {
  const [typed, setTyped] = useState(null);
  const bad = typed !== null && !/^#[0-9a-f]{6}$/i.test(typed);
  function type(text) {
    const hex = text.trim();
    setTyped(text);
    if (/^#[0-9a-f]{6}$/i.test(hex)) { onChange(hex.toUpperCase()); setTyped(null); }
  }
  return (
    <div className="flex items-center gap-3">
      <input suppressHydrationWarning type="color" aria-label={label} value={value.toLowerCase()} onChange={(e) => { setTyped(null); onChange(e.target.value.toUpperCase()); }} className="h-11 w-12 shrink-0 cursor-pointer rounded border border-edge bg-panel p-1" />
      <span className="flex-1">{label}{bad && <span className="block text-sm text-bad">Use a code like #1060B0</span>}</span>
      <input suppressHydrationWarning type="text" aria-label={`${label}, colour code`} aria-invalid={bad || undefined} value={typed ?? value} onChange={(e) => type(e.target.value)} onBlur={() => setTyped(null)} maxLength={7} spellCheck={false} className="w-24 rounded border border-edge bg-panel px-2 py-2 font-mono text-sm" />
    </div>
  );
}

/** Colours for the navbar, cards, buttons and so on, one part at a time. */
function Parts({ tokens, sets, onChange }) {
  const put = (name, part) => onChange({ parts: { ...tokens.parts, [name]: part } });
  function choose(name, style) {
    // "My own colours" starts from what is on the screen now.
    put(name, style === "follow" ? undefined : style === "own" ? { style, colors: colorsOfPart(tokens, name, "colors"), dark: colorsOfPart(tokens, name, "dark") } : { style });
  }
  return Object.entries(PARTS).map(([name, { label, colors }]) => {
    const part = tokens.parts[name];
    return (
      <div key={name} className="space-y-3 border-t border-line pt-4 first:border-0 first:pt-0">
        <label className="block font-semibold">{label}
          <select suppressHydrationWarning value={part?.style ?? "follow"} onChange={(e) => choose(name, e.target.value)} className={`${inputClass} font-normal`}>
            {stylesFor(name).map((style) => <option key={style} value={style}>{PART_STYLES[style]}</option>)}
          </select>
        </label>
        {part?.style === "own" && sets.map(([key, words]) => (
          <fieldset key={key} className="space-y-2">
            {sets.length > 1 && <legend className="mb-1 text-sm text-dim">{words}</legend>}
            {Object.entries(colors).map(([color, what]) => (
              <ColorField key={color} label={what} value={colorsOfPart(tokens, name, key)[color]} onChange={(value) => put(name, { ...part, [key]: { ...part[key], [color]: value } })} />
            ))}
          </fieldset>
        ))}
      </div>
    );
  });
}

/** Shows the real website, with the look being edited laid over it. */
function Preview({ tokens, pages, view, onView }) {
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
    style.textContent = themeToCss({ ...tokens, mode: view }, ":root:root");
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
    <section aria-label="Preview" className="flex min-h-[36rem] flex-col gap-3 bg-soft p-4 lg:min-h-0">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">Page
          <select suppressHydrationWarning value={path} onChange={(e) => setPath(e.target.value)} className="min-h-11 max-w-56 rounded border border-edge bg-panel px-2">
            {pages.map((page) => <option key={page.path} value={page.path}>{page.title}</option>)}
          </select>
        </label>
        <span role="group" aria-label="Screen size" className="flex gap-2">
          {Object.keys(DEVICES).map((name) => <button key={name} type="button" aria-pressed={device === name} onClick={() => setDevice(name)} className={quietButton}>{name}</button>)}
        </span>
        {tokens.mode === "system" && (
          <span role="group" aria-label="Light or dark" className="flex gap-2">
            {[["light", "Light"], ["dark", "Dark"]].map(([key, words]) => <button key={key} type="button" aria-pressed={view === key} onClick={() => onView(key)} className={quietButton}>{words}</button>)}
          </span>
        )}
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
  const [chosenView, setView] = useState("light");
  const dirty = !same(tokens, live.tokens);
  useUnsaved(dirty);

  const change = (part) => { setTokens((now) => ({ ...now, ...part })); setState(null); };
  // Reading through the schema puts the settings in one order, so comparing is safe.
  const open = (look) => { setTokens(themeSchema.parse(look)); setState(null); };
  const view = tokens.mode === "system" ? chosenView : tokens.mode;
  // Only the colours visitors can see need checking and editing.
  const sets = [["colors", "Light colours", "light"], ["dark", "Dark colours", "dark"]].filter(([, , mode]) => tokens.mode === "system" || tokens.mode === mode);
  const warnings = sets.flatMap(([key, label]) => [...contrastWarnings(tokens[key]), ...partWarnings(tokens, key)].map((w) => ({ ...w, label: sets.length > 1 ? `${label}: ${w.label.toLowerCase()}` : w.label })));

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
              <div className="mt-4 border-l-4 border-warn bg-warn-soft px-3 py-2 text-warn">
                <p className="font-semibold">Hard to read</p>
                <ul className="list-disc pl-5">{warnings.map((w) => <li key={w.label}>{w.label}: {w.ratio} to 1</li>)}</ul>
                <p className="mt-1 text-sm">Aim for at least 4.5 to 1 by making one colour darker or lighter.</p>
                {sets.some(([key]) => contrastWarnings(tokens[key]).length > 0) && <button type="button" className={`${quietButton} mt-2`} onClick={() => change(Object.fromEntries(sets.map(([key]) => [key, readable(tokens[key])])))}>Make them readable</button>}
              </div>
            )}
          </div>
          <Group title="Light or dark" open>
            <div role="radiogroup" aria-label="Light or dark" className="space-y-1">
              {Object.entries(MODES).map(([mode, words]) => (
                <label key={mode} className="flex min-h-11 items-center gap-3">
                  <input suppressHydrationWarning type="radio" name="mode" className="size-5" checked={tokens.mode === mode} onChange={() => change({ mode })} />{words}
                </label>
              ))}
            </div>
          </Group>
          <Group title="Tailwind palettes" open><Palettes tokens={tokens} onChange={change} /></Group>
          <Group title="Start from a look">
            <ul className="space-y-2">
              {looks.map((look) => (
                <li key={look.id} className="flex items-center gap-2">
                  <button type="button" aria-pressed={same(themeSchema.parse(look.tokens), tokens)} onClick={() => open(look.tokens)} className={`${quietButton} flex flex-1 items-center justify-between gap-3 text-left`}>{look.name}<Swatches colors={look.tokens.mode === "dark" ? look.tokens.dark : look.tokens.colors} /></button>
                  {!look.builtIn && <button type="button" className="min-h-11 px-2 text-bad underline" onClick={() => remove(look)} aria-label={`Delete ${look.name}`}>Delete</button>}
                </li>
              ))}
            </ul>
          </Group>
          {sets.map(([key, label]) => (
            <Group key={key} title={label}>
              {key === "dark" && <button type="button" className={quietButton} onClick={() => change({ dark: darkFrom(tokens.colors) })}>Make these from the light colours</button>}
              {Object.keys(COLOR_LABELS).map((name) => <ColorField key={name} label={COLOR_LABELS[name]} value={tokens[key][name]} onChange={(value) => change({ [key]: { ...tokens[key], [name]: value } })} />)}
            </Group>
          ))}
          <Group title="Navbar, buttons and other parts" open>
            <p className="text-sm text-dim">Each part can keep its usual colours, use one of the theme’s colours, or have its own.</p>
            <Parts tokens={tokens} sets={sets} onChange={change} />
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
            <p className="text-sm text-dim">These fonts are already on people’s devices, so pages open fast. They can look slightly different on each device.</p>
          </Group>
          <Group title="Shape and layout">
            {Object.entries(SLIDERS).map(([key, [label, min, max, step, show]]) => (
              <label key={key} className="block font-semibold">{label}: <span className="font-normal">{show(tokens[key])}</span>
                <input suppressHydrationWarning type="range" min={min} max={max} step={step} value={tokens[key]} aria-valuetext={show(tokens[key])} onChange={(e) => change({ [key]: Number(e.target.value) })} className="mt-1 block h-8 w-full accent-brand" />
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
              <p className="text-sm text-dim">Saving does not change the website. Using the same name again replaces the saved look.</p>
              <button className={quietButton} disabled={busy}>Save look</button>
            </form>
          </Group>
          <Group title="Published before"><HistoryList history={work.history} onOpen={open} /></Group>
        </div>
        <Preview tokens={tokens} pages={pages} view={view} onView={setView} />
      </div>
    </div>
  );
}
