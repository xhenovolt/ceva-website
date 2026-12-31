import { AdminNav } from "@/components/admin/nav";
import { requirePageStaff } from "@/lib/admin/page";
import { can, ROLE_LABELS } from "@/lib/permissions";

const LINKS = [
  { href: "/admin", label: "Dashboard", needs: "admin.view" },
  { href: "/admin/pages", label: "Pages", needs: "admin.view" },
  { href: "/admin/entries", label: "News, stories and more", needs: "admin.view" },
  { href: "/admin/sections", label: "Shared sections", needs: "admin.view" },
  { href: "/admin/media", label: "Media", needs: "admin.view" },
  { href: "/admin/inbox", label: "Inbox", needs: "inbox.manage" },
  { href: "/admin/forms", label: "Forms", needs: "form.manage" },
  { href: "/admin/menus", label: "Menus", needs: "menu.manage" },
  { href: "/admin/announcement", label: "Announcement", needs: "content.publish" },
  { href: "/admin/theme", label: "Theme", needs: "theme.manage" },
  { href: "/admin/brand", label: "Logo and icon", needs: "theme.manage" },
  { href: "/admin/donations", label: "Donations", needs: "donation.manage" },
  { href: "/admin/settings", label: "Site settings", needs: "settings.manage" },
  { href: "/admin/staff", label: "Staff", needs: "user.manage" },
  { href: "/admin/activity", label: "Activity log", needs: "audit.view" },
];

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function PanelLayout({ children }) {
  const staff = await requirePageStaff();
  const links = LINKS.filter((l) => can(staff.role, l.needs)).map(({ href, label }) => ({ href, label }));
  return (
    <div className="min-h-full md:flex">
      <AdminNav links={links} name={staff.name} roleLabel={ROLE_LABELS[staff.role]} />
      <main className="w-full max-w-4xl p-4 md:p-8">{children}</main>
    </div>
  );
}
