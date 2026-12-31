"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { CHOICE_COOKIE, COOKIE_DAYS, readChoice } from "@/lib/visits/choice";

const CHANGED = "ceva-cookies";
let asked = false;
const listen = (tell) => { window.addEventListener(CHANGED, tell); return () => window.removeEventListener(CHANGED, tell); };
/** Some browsers already say no for their owner. */
const state = () => (asked ? "ask" : readChoice(document.cookie) ?? (navigator.globalPrivacyControl ? "no" : "ask"));

function decide(choice) {
  document.cookie = `${CHOICE_COOKIE}=${choice}; path=/; max-age=${COOKIE_DAYS * 86_400}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  if (choice === "no") fetch("/api/visit", { method: "DELETE", keepalive: true }).catch(() => {});
  asked = false;
  window.dispatchEvent(new Event(CHANGED));
}

/** Tells the server which page someone opened, once they have really looked at it. */
export function CountVisit() {
  const path = usePathname();
  const from = useRef(null);
  useEffect(() => {
    from.current ??= document.referrer;
    let timer;
    const count = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", count);
      timer = setTimeout(() => {
        fetch("/api/visit", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path, from: from.current, driven: navigator.webdriver || undefined }) }).catch(() => {});
        // Only the first page of a visit has a source.
        from.current = "";
      }, 1000);
    };
    document.addEventListener("visibilitychange", count);
    count();
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", count); };
  }, [path]);
  return null;
}

/** Asks about the optional cookie. Both answers are equally easy, and the page works the same either way. */
export function CookieNotice({ text, privacy }) {
  const now = useSyncExternalStore(listen, state, () => "waiting");
  if (now !== "ask") return null;
  return (
    <section aria-label="Cookies" className="s-cookies">
      <p>{text}{privacy && <> <Link href="/privacy">Read about your privacy</Link></>}</p>
      <div>
        <button type="button" onClick={() => decide("no")}>Decline</button>
        <button type="button" onClick={() => decide("yes")}>Accept</button>
      </div>
    </section>
  );
}

/** In the footer, for people who want to change their answer. */
export function CookieChoices() {
  return <button suppressHydrationWarning type="button" className="s-cookies-again" onClick={() => { asked = true; window.dispatchEvent(new Event(CHANGED)); }}>Cookie choices</button>;
}
