import { OldAddresses, RedirectForm, RedirectList } from "@/components/admin/redirect-list";
import { PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { findRedirect, listOldAddresses, listRedirects } from "@/lib/redirects";

export const metadata = { title: "Old addresses" };

// Depends on who is signed in, so it waits for the server.
export const instant = false;

const text = (value) => (typeof value === "string" ? value.trim().slice(0, 200) : "");

export default async function RedirectsPage({ searchParams }) {
  await requirePageStaff("redirect.manage");
  const { q, edit } = await searchParams;
  const search = text(q);
  const [redirects, old, editing] = await Promise.all([listRedirects(search), listOldAddresses(), text(edit) ? findRedirect(text(edit)) : null]);
  return (
    <div className="space-y-6">
      <PageHead title="Old addresses">When a page has moved, send its old address to the new one, so old links and Google results still work.</PageHead>
      <RedirectForm key={editing?.id ?? "new"} editing={editing} />
      <RedirectList redirects={redirects} search={search} />
      <OldAddresses items={old} />
    </div>
  );
}
