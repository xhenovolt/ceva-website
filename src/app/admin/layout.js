import { Suspense } from "react";

export const metadata = {
  title: { default: "CEVA admin", template: "%s | CEVA admin" },
  robots: { index: false, follow: false },
};

// Every admin page depends on who is signed in, so it may wait for the server.
export const instant = false;

export default function AdminLayout({ children }) {
  return (
    // Scrolls inside its own frame, which the page editor needs.
    <div className="fixed inset-0 overflow-y-auto bg-slate-50 text-slate-900">
      <Suspense fallback={<p className="p-6">Loading…</p>}>{children}</Suspense>
    </div>
  );
}
