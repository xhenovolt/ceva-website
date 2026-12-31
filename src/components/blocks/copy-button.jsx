"use client";

import { useState } from "react";

/** Copies a value. If the browser refuses, the text beside it can still be selected. */
export function CopyButton({ value, label }) {
  const [words, setWords] = useState("Copy");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setWords("Copied");
    } catch {
      setWords("Select it to copy");
    }
    setTimeout(() => setWords("Copy"), 2500);
  }
  return <button type="button" className="b-copy" onClick={copy}><span aria-live="polite">{words}</span><span className="sr-only"> {label}</span></button>;
}
