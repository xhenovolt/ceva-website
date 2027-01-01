"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { quietButton } from "./styles";

// Big, so it is fetched only when someone edits a photo.
const PhotoEditor = dynamic(() => import("./photo/editor"), { ssr: false, loading: () => <span role="status" className="text-sm">Opening…</span> });

/** Opens the photo editor. `onSaved` gets the photo that was saved, which is a new one after "Save as a new photo". */
export function PhotoEdit({ file, onSaved, label = "Edit photo", className = quietButton }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && <PhotoEditor file={file} onSaved={onSaved} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The same on a page of the media library, which then shows the saved photo. */
export function PhotoEditHere({ file, className, label }) {
  const router = useRouter();
  return <PhotoEdit file={file} className={className} label={label} onSaved={(saved) => { if (saved.id === file.id) router.refresh(); else router.push(`/admin/media/${saved.id}`); }} />;
}
