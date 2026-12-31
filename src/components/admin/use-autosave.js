"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Saves a draft by itself shortly after each change, and publishes only what was saved.
 * @param {{ base: string, save: (latest: any, base: string) => Promise<object>, publish: () => Promise<object> }} options
 * `base` is the time of the copy that was opened, which the server compares
 */
export function useAutosave({ base, save, publish: send }) {
  const [status, setStatus] = useState({ text: "All changes saved" });
  const [publishing, setPublishing] = useState(false);
  const work = useRef({ base, latest: null, dirty: false, stopped: false, timer: null, running: null });

  async function flush() {
    const w = work.current;
    clearTimeout(w.timer);
    if (w.running) await w.running;
    if (!w.dirty || w.stopped) return !w.stopped;
    w.dirty = false;
    setStatus({ text: "Saving…" });
    w.running = save(w.latest, w.base).catch(() => null);
    const result = await w.running;
    w.running = null;
    if (result?.ok) {
      w.base = result.base;
      if (!w.dirty) setStatus({ text: result.message });
      return true;
    }
    w.dirty = true;
    if (result) {
      // Someone else's version, or data the server refuses: trying again would not help.
      w.stopped = /Reload/.test(result.message);
      setStatus({ text: result.message, bad: true });
    } else {
      setStatus({ text: "Not saved. Trying again in a few seconds.", bad: true });
      w.timer = setTimeout(flush, 5000);
    }
    return false;
  }

  function change(latest) {
    const w = work.current;
    w.latest = latest;
    w.dirty = true;
    if (w.stopped) return;
    clearTimeout(w.timer);
    w.timer = setTimeout(flush, 1500);
  }

  async function publish() {
    setPublishing(true);
    if (await flush()) {
      const result = await send().catch(() => ({ ok: false, message: "Not published. Check your connection and try again." }));
      if (result.ok) work.current.base = result.base;
      setStatus({ text: result.message, bad: !result.ok });
    }
    setPublishing(false);
  }

  useEffect(() => {
    const w = work.current;
    const warn = (event) => { if (w.dirty || w.running) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); clearTimeout(w.timer); };
  }, []);

  return { status, publishing, change, publish };
}
