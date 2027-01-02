import { cookies } from "next/headers";
import { AdminFrame } from "@/components/admin/nav";
import { ACCENT_COOKIE, MODE_COOKIE, readAccent, readMode, SLIM_COOKIE } from "@/lib/admin/look";
import { requirePageStaff } from "@/lib/admin/page";
import { GROUPS, MAKE } from "@/lib/admin/screens";
import { countNew } from "@/lib/forms/store";
import { can, ROLE_LABELS } from "@/lib/permissions";
import { find } from "../find";

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function PanelLayout({ children }) {
  const staff = await requirePageStaff();
  const [saved, waiting] = await Promise.all([cookies(), can(staff.role, "inbox.manage") ? countNew() : 0]);
  const allowed = (list) => list.filter((item) => can(staff.role, item.needs));
  const groups = GROUPS.map(({ title, links }) => ({ title, links: allowed(links).map((link) => ({ ...link, count: link.href === "/admin/inbox" ? waiting : 0 })) })).filter((group) => group.links.length);
  return (
    <AdminFrame groups={groups} make={allowed(MAKE)} find={find} name={staff.name} roleLabel={ROLE_LABELS[staff.role]} mode={readMode(saved.get(MODE_COOKIE)?.value)} accent={readAccent(saved.get(ACCENT_COOKIE)?.value)} slim={saved.get(SLIM_COOKIE)?.value === "true"}>
      {children}
    </AdminFrame>
  );
}
