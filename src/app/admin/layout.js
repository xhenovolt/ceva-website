import "./admin.css";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { MODE_COOKIE, readMode } from "@/lib/admin/look";

export const metadata = {
  title: { default: "CEVA admin", template: "%s | CEVA admin" },
  robots: { index: false, follow: false },
};

// Every admin page depends on who is signed in, so it may wait for the server.
export const instant = false;

export default async function AdminLayout({ children }) {
  const mode = readMode((await cookies()).get(MODE_COOKIE)?.value);
  return (
    // Scrolls inside its own frame, which the page editor needs.
    <div className="adm fixed inset-0 overflow-y-auto bg-canvas" data-mode={mode}>
      <Suspense fallback={<p role="status" className="p-6">Loading…</p>}>{children}</Suspense>
    </div>
  );
}
