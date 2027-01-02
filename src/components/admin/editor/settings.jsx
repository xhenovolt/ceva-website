"use client";

import { FieldTab } from "@puckeditor/core";
import { BLOCKS } from "@/components/blocks";
import { ABOUT, matters, partOf } from "@/lib/blocks/about";
import { Icon } from "../icons";
import { usePuck } from "./context";

const PARTS = { content: "Content", options: "Options", look: "Look" };
const TIPS = [
  ["edit", "Press a section to change it", "Press its words once more to type straight on the page."],
  ["plus", "Add a section", "Press Add, then choose one. It goes below the section you chose."],
  ["pictures", "Put a photo anywhere", "Press Photo or video in the bar on a section, and drag it to its place."],
  ["undo", "Made a mistake?", "Press the curved arrow at the top, or Ctrl and Z."],
  ["check", "Nobody sees it yet", "Your work is saved as a draft by itself. It goes live when you press Publish."],
];

/** The settings of the chosen section in tabs, or some help when none is chosen. */
export function Settings({ fields }) {
  const type = usePuck((s) => s.selectedItem?.type), props = usePuck((s) => s.selectedItem?.props);
  const block = BLOCKS[type];
  if (!block) return <ul className="ed-tips">{TIPS.map(([icon, title, words]) => <li key={icon}><Icon name={icon} /><span><strong>{title}</strong>{words}</span></li>)}</ul>;
  const names = Object.keys(fields).filter((name) => block.fields[name] && matters(name, props));
  return (
    <>
      <p className="ed-says">{ABOUT[type]?.says}.</p>
      {Object.entries(PARTS).map(([part, title]) => {
        const own = names.filter((name) => partOf(name, block.fields[name]) === part);
        return own.length > 0 && <FieldTab key={part} label={title} value={part}><div className="ed-fields" data-part={part}>{own.map((name) => <div key={name}>{fields[name]}</div>)}</div></FieldTab>;
      })}
    </>
  );
}
