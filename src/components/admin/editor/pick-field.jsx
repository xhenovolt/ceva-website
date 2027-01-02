"use client";

import { useContext } from "react";
import { inputClass } from "../styles";
import { SharedContext } from "./context";

/** Chooses a shared section or a form from a list. */
export function PickField({ kind, label, value, onChange }) {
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
