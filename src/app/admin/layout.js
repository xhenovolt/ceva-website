import { Suspense } from "react";

export const metadata = {
  title: { default: "CEVA admin", template: "%s | CEVA admin" },
  robots: { index: false, follow: false },
};

// Every admin page depends on who is signed in, so it may wait for the server.
export const instant = false;

export default function AdminLayout({ children }) {
  return (
    // Covers the public navigation bar, which the root layout draws on every page.
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-50 text-slate-900">
      <Suspense fallback={<p className="p-6">Loading…</p>}>{children}</Suspense>
    </div>
  );
}
