"use client";

import { Extension } from "@tiptap/core";
import Blockquote from "@tiptap/extension-blockquote";
import Bold from "@tiptap/extension-bold";
import Document from "@tiptap/extension-document";
import HardBreak from "@tiptap/extension-hard-break";
import Heading from "@tiptap/extension-heading";
import Italic from "@tiptap/extension-italic";
import Link from "@tiptap/extension-link";
import { BulletList, ListItem, ListKeymap, OrderedList } from "@tiptap/extension-list";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { history, redo, undo } from "@tiptap/pm/history";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { safeHref } from "@/lib/blocks/fields";
import { useState } from "react";
import { inputClass, quietButton } from "./styles";

const run = (command) => ({ editor }) => command(editor.state, editor.view.dispatch);
const Undo = Extension.create({
  name: "undo",
  addProseMirrorPlugins: () => [history()],
  addKeyboardShortcuts: () => ({ "Mod-z": run(undo), "Mod-y": run(redo), "Shift-Mod-z": run(redo) }),
});

// The same few styles the server keeps. Anything else that is pasted in is dropped.
const EXTENSIONS = [
  Document, Paragraph, Text, Bold, Italic, Heading.configure({ levels: [3, 4] }), BulletList, OrderedList, ListItem, ListKeymap, Blockquote, HardBreak, Undo,
  Link.configure({ openOnClick: false, autolink: false, HTMLAttributes: { target: null, rel: null }, isAllowedUri: (url) => Boolean(safeHref(url)) }),
];

const BUTTONS = [
  ["bold", "Bold", (c) => c.toggleBold()], ["italic", "Italic", (c) => c.toggleItalic()],
  ["heading", "Heading", (c) => c.toggleHeading({ level: 3 })], ["bulletList", "List", (c) => c.toggleBulletList()],
  ["orderedList", "Numbers", (c) => c.toggleOrderedList()], ["blockquote", "Quote", (c) => c.toggleBlockquote()],
];

export function RichTextBox({ id, label, describedBy, value, onChange }) {
  const [address, setAddress] = useState(null);
  const [problem, setProblem] = useState(false);
  const editor = useEditor({
    extensions: EXTENSIONS, content: value, immediatelyRender: false,
    editorProps: { attributes: { id, role: "textbox", "aria-multiline": "true", "aria-label": label, ...(describedBy && { "aria-describedby": describedBy }), class: "rich-box min-h-60 px-3 py-2 focus:outline-none" } },
    onUpdate: ({ editor: now }) => onChange(now.isEmpty ? "" : now.getHTML()),
  });
  const active = useEditorState({ editor, selector: ({ editor: now }) => Object.fromEntries([...BUTTONS.map(([name]) => name), "link"].map((name) => [name, now?.isActive(name) ?? false])) }) ?? {};
  const small = `${quietButton} px-2.5 text-sm`;

  function setLink() {
    const href = safeHref(address);
    if (address.trim() && !href) { setProblem(true); return; }
    const chain = editor.chain().focus().extendMarkRange("link");
    (href ? chain.setLink({ href }) : chain.unsetLink()).run();
    setAddress(null);
  }

  return (
    <div className="mt-1 rounded border border-slate-400 bg-white focus-within:outline-3 focus-within:outline-offset-1 focus-within:outline-blue-700">
      <div role="group" aria-label={`Styles for ${label}`} className="flex flex-wrap gap-1 border-b border-slate-300 p-1.5">
        {BUTTONS.map(([name, words, command]) => <button key={name} type="button" aria-pressed={active[name] ?? false} disabled={!editor} className={small} onClick={() => command(editor.chain().focus()).run()}>{words}</button>)}
        <button type="button" aria-pressed={active.link ?? false} aria-expanded={address !== null} disabled={!editor} className={small} onClick={() => { setProblem(false); setAddress(address === null ? editor.getAttributes("link").href ?? "" : null); }}>Link</button>
      </div>
      {address !== null && (
        <div className="flex flex-wrap items-end gap-2 border-b border-slate-300 p-2">
          <label className="grow text-sm font-semibold">Where the marked words lead. Leave it empty to remove the link.
            <input autoFocus value={address} placeholder="/contact or https://…" onChange={(e) => { setAddress(e.target.value); setProblem(false); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setLink(); } }} className={`${inputClass} font-normal`} />
          </label>
          <button type="button" className={small} onClick={setLink}>Set link</button>
          {problem && <p role="alert" className="basis-full text-sm text-red-800">That does not look right. Start it with https:// or /</p>}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
