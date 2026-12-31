"use client";

import { useState } from "react";
import { linkPhoto } from "@/app/admin/(panel)/media/actions";
import { mustCopy, photoAddress } from "@/lib/media/address";
import { buttonClass, inputClass } from "./styles";

/** Uses a photo that is already on the internet, with a preview as soon as its address is typed. */
export function PhotoLink({ onAdded }) {
  const [address, setAddress] = useState("");
  const [size, setSize] = useState(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const found = address.trim() ? photoAddress(address) : {};

  function type(value) {
    setAddress(value);
    setSize(null);
    setProblem("");
  }
  async function add() {
    setBusy(true);
    const result = await linkPhoto({ address, ...size }).catch(() => ({ ok: false, message: "Not added. Check your connection and try again." }));
    setBusy(false);
    if (!result.ok) return setProblem(result.message);
    type("");
    onAdded(result.file);
  }
  const words = problem || found.problem;
  return (
    <div className="mb-4 space-y-2 rounded-lg border border-line p-3">
      <label className="block text-sm font-semibold">Or paste the address of a photo on the internet
        <input suppressHydrationWarning type="url" value={address} placeholder="https://…" onChange={(e) => type(e.target.value)} className={`${inputClass} font-normal`} />
      </label>
      <p role="status" className="text-sm text-warn empty:hidden">{words}</p>
      {found.url && (
        <div className="flex flex-wrap items-end gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a photo elsewhere, shown as visitors would get it */}
          <img key={found.url} src={found.url} alt="The photo at this address" referrerPolicy="no-referrer" className="max-h-56 max-w-full rounded-lg bg-soft"
            onLoad={(e) => { setProblem(""); setSize({ width: e.currentTarget.naturalWidth || null, height: e.currentTarget.naturalHeight || null }); }}
            onError={() => { setSize(null); setProblem("No photo could be shown from this address. It may be private, or it leads to a page and not to the photo itself."); }} />
          {size && <button type="button" className={buttonClass} disabled={busy} onClick={add}>{busy ? "Adding…" : "Use this photo"}</button>}
          {size && <p className="basis-full text-sm text-dim">{mustCopy(found.url) ? "Facebook and Instagram change their addresses after some days, so the library keeps a copy of this photo." : "The photo stays where it is. If it is taken down there, it disappears here too."}</p>}
        </div>
      )}
    </div>
  );
}
