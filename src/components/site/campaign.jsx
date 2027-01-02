"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { leadsHere, mayShow, MARK } from "@/lib/campaign";

const DELAY = 1200;
const read = (store) => { try { return store.getItem(MARK); } catch { return null; } };

/** A window that opens by itself when someone comes to the website. It waits for the page, and stays away once it was closed. */
export function CampaignWindow({ mark, again, link, children }) {
  const dialog = useRef(null);
  const path = usePathname();
  const here = leadsHere(link, path) || path === "/donate";
  useEffect(() => {
    if (here) return;
    const timer = setTimeout(() => {
      // Nobody is interrupted while they write, or while another window is open.
      if (document.querySelector("dialog[open]") || document.activeElement?.matches("input, textarea, select")) return;
      if (dialog.current && mayShow({ mark, again, kept: read(localStorage), visit: read(sessionStorage) })) dialog.current.showModal();
    }, DELAY);
    return () => clearTimeout(timer);
  }, [mark, again, here]);

  function seen() {
    const value = JSON.stringify({ mark, at: Date.now() });
    try { localStorage.setItem(MARK, value); sessionStorage.setItem(MARK, value); } catch { /* A private window may refuse. */ }
  }
  return (
    <dialog ref={dialog} aria-labelledby="campaign-words" className="s-campaign" onClose={seen} onClick={(event) => {
      if (event.target === event.currentTarget || event.target.closest("a")) event.currentTarget.close();
    }}>
      <div>
        <button type="button" className="s-campaign-close" aria-label="Close" onClick={() => dialog.current.close()}>×</button>
        {children}
      </div>
    </dialog>
  );
}
