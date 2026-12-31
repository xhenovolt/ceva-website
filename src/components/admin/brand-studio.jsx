"use client";

import { useState } from "react";
import { publishBrand } from "@/app/admin/(editor)/brand/actions";
import { SiteHeader } from "@/components/site/header";
import { iconUrl } from "@/lib/media/rules";
import { MediaField } from "./media-field";
import { attempt, StudioBar, useUnsaved } from "./studio";
import { quietButton } from "./styles";

const only = ({ logo, icon, showName }) => ({ logo: logo && { id: logo.id }, icon: icon && { id: icon.id }, showName });
const same = (a, b) => JSON.stringify(only(a)) === JSON.stringify(only(b));

export function BrandStudio({ work, menu, look }) {
  const [live, setLive] = useState(work);
  const [brand, setBrand] = useState(work);
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const dirty = !same(brand, live);
  useUnsaved(dirty);
  const change = (part) => { setBrand((now) => ({ ...now, ...part })); setState(null); };

  async function publish() {
    setBusy(true);
    const result = await attempt(publishBrand(only(brand)));
    if (result.ok) setLive(brand);
    setState(result);
    setBusy(false);
  }

  const stay = (event) => { if (event.target.closest("a")) event.preventDefault(); };
  return (
    <div className="min-h-full">
      <StudioBar title="Logo and icon" dirty={dirty} busy={busy} onPublish={publish} state={state}>
        <button type="button" className={quietButton} disabled={!dirty} onClick={() => { setBrand(live); setState(null); }}>Undo changes</button>
      </StudioBar>
      <section aria-label="Preview" onClickCapture={stay} className="relative z-10 border-b border-line bg-soft pb-6">
        <h2 className="px-4 py-2 text-sm font-semibold">Preview</h2>
        <SiteHeader menu={menu} look={look} brand={brand} />
      </section>
      <div className="mx-auto max-w-4xl space-y-6 p-4 pb-16 md:p-8">
        <p>Upload your picture in the media library first. Give it a description, and set consent to “Nobody can be recognised”.</p>
        <section className="adm-card space-y-4">
          <h2 className="text-xl font-bold">Logo</h2>
          <p>A PNG with a see-through background works best. Without one, CEVA’s round emblem is used.</p>
          <MediaField kind="image" label="Logo at the top of every page" value={brand.logo} onChange={(logo) => change({ logo })} />
          <label className="flex min-h-11 items-center gap-3">
            <input suppressHydrationWarning type="checkbox" checked={brand.showName} onChange={(e) => change({ showName: e.target.checked })} className="h-5 w-5 accent-brand" />
            Write the name beside it. Turn this off if the logo already has the name in it.
          </label>
        </section>
        <section className="adm-card space-y-4">
          <h2 className="text-xl font-bold">Browser icon</h2>
          <p>The small picture on browser tabs. Use a simple square picture, because it is shown very small.</p>
          <MediaField kind="image" label="Browser icon" value={brand.icon} onChange={(icon) => change({ icon })} />
          <p className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- shown at its real size */}
            <img src={brand.icon ? iconUrl(brand.icon) : "/icon.png"} alt="" width="16" height="16" />
            {/* eslint-disable-next-line @next/next/no-img-element -- shown at its real size */}
            <img src={brand.icon ? iconUrl(brand.icon) : "/icon.png"} alt="" width="32" height="32" />
            How it looks on a tab
          </p>
        </section>
      </div>
    </div>
  );
}
