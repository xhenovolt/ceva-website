import "./admin.css";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { ACCENT_COOKIE, MODE_COOKIE, readAccent, readMode } from "@/lib/admin/look";

export const metadata = {
  title: { default: "CEVA admin", template: "%s | CEVA admin" },
  robots: { index: false, follow: false },
};

// Every admin page depends on who is signed in, so it may wait for the server.
export const instant = false;

export default async function AdminLayout({ children }) {
  const saved = await cookies();
  return (
    // Scrolls inside its own frame, which the page editor needs.
    <div className="adm fixed inset-0 overflow-y-auto bg-canvas" data-mode={readMode(saved.get(MODE_COOKIE)?.value)} data-accent={readAccent(saved.get(ACCENT_COOKIE)?.value)}>
      <Suspense fallback={<p role="status" className="p-6">Loading…</p>}>{children}</Suspense>
    </div>
  );
}
