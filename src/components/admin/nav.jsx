"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export function AdminNav({ links, name, roleLabel }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  async function signOut() {
    try { await authClient.signOut(); } finally { window.location.assign("/admin/login"); }
  }

  return (
    <div className="border-b border-slate-300 bg-slate-900 text-white md:w-60 md:shrink-0 md:border-b-0">
      <div className="flex items-center justify-between p-4">
        <Link href="/admin" className="text-lg font-bold">CEVA admin</Link>
        <button suppressHydrationWarning type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)} className="min-h-11 rounded border border-slate-500 px-3 md:hidden">
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <div id="admin-menu" className={`${open ? "block" : "hidden"} px-2 pb-4 md:block`}>
        <nav aria-label="Admin">
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={() => setOpen(false)} aria-current={pathname === link.href || (link.href !== "/admin" && pathname.startsWith(`${link.href}/`)) ? "page" : undefined} className="block rounded px-3 py-2.5 hover:bg-slate-700 aria-[current=page]:bg-blue-800 aria-[current=page]:font-semibold">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-4 border-t border-slate-700 px-3 pt-4 text-sm">
          <p className="font-semibold">{name}</p>
          <p className="text-slate-300">{roleLabel}</p>
          <button suppressHydrationWarning type="button" onClick={signOut} className="mt-2 min-h-11 underline">Sign out</button>
        </div>
      </div>
    </div>
  );
}
