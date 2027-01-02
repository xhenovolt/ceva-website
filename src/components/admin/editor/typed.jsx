"use client";

import { InlineTextField } from "@puckeditor/core";
import { usePuck } from "./context";

/** Words of a chosen section are typed straight on the page. `ending` colours the last word, as on the website. */
function Typed({ componentId, propPath, value, isReadOnly, label, lines, ending }) {
  const chosen = usePuck((s) => s.selectedItem?.props.id === componentId);
  if (chosen) return <InlineTextField componentId={componentId} propPath={propPath} value={value} isReadOnly={isReadOnly} placeholder={`Write here: ${label}`} opts={{ disableLineBreaks: !lines }} />;
  if (!value) return <span className="b-hint">{label}</span>;
  const cut = ending ? value.trim().lastIndexOf(" ") : -1;
  return cut < 1 ? value : <>{value.slice(0, cut + 1)}<span>{value.slice(cut + 1)}</span></>;
}

// A box that was emptied while typing must stay, or the cursor would be lost.
const begun = new Set();

const transform = (lines) => function Words({ value, field, componentId, propPath, isReadOnly }) {
  const typed = field.metadata?.typed, key = `${componentId} ${propPath}`;
  if (!typed) return value;
  if (value) begun.add(key);
  else if (typed !== "always" && !begun.has(key)) return value;
  return <Typed {...{ componentId, propPath, isReadOnly, lines }} value={value ?? ""} label={field.label} />;
};

export const typing = { text: transform(false), textarea: transform(true) };
