import { cookies } from "next/headers";
import { AdminFrame } from "@/components/admin/nav";
import { MODE_COOKIE, readMode, SLIM_COOKIE } from "@/lib/admin/look";
import { requirePageStaff } from "@/lib/admin/page";
import { countNew } from "@/lib/forms/store";
import { can, ROLE_LABELS } from "@/lib/permissions";

const GROUPS = [
  { title: "Home", links: [
    { href: "/admin", label: "Dashboard", icon: "home", needs: "admin.view" },
    { href: "/admin/visitors", label: "Visitors", icon: "visitors", needs: "admin.view" },
    { href: "/admin/inbox", label: "Inbox", icon: "inbox", needs: "inbox.manage" },
  ] },
  { title: "Content", links: [
    { href: "/admin/pages", label: "Pages", icon: "pages", needs: "admin.view" },
    { href: "/admin/pictures", label: "Pictures on pages", icon: "pictures", needs: "content.draft" },
    { href: "/admin/map", label: "Map", icon: "map", needs: "content.publish" },
    { href: "/admin/entries?type=event", label: "Events", icon: "calendar", needs: "admin.view" },
    { href: "/admin/entries?type=news", label: "News", icon: "entries", needs: "admin.view" },
    { href: "/admin/entries?type=album", label: "Photo albums", icon: "album", needs: "admin.view" },
    { href: "/admin/entries?type=story", label: "Stories, team and more", icon: "stories", needs: "admin.view" },
    { href: "/admin/sections", label: "Shared sections", icon: "sections", needs: "admin.view" },
    { href: "/admin/media", label: "Photo library", icon: "media", needs: "admin.view" },
    { href: "/admin/forms", label: "Forms", icon: "forms", needs: "form.manage" },
  ] },
  { title: "Design", links: [
    { href: "/admin/theme", label: "Theme", icon: "theme", needs: "theme.manage" },
    { href: "/admin/brand", label: "Logo and icon", icon: "brand", needs: "theme.manage" },
    { href: "/admin/menus", label: "Menus", icon: "menus", needs: "menu.manage" },
    { href: "/admin/announcement", label: "Announcement", icon: "announcement", needs: "content.publish" },
  ] },
  { title: "Manage", links: [
    { href: "/admin/donations", label: "Donations", icon: "donations", needs: "donation.manage" },
    { href: "/admin/redirects", label: "Old addresses", icon: "redirects", needs: "redirect.manage" },
    { href: "/admin/settings", label: "Site settings", icon: "settings", needs: "settings.manage" },
    { href: "/admin/staff", label: "Staff", icon: "staff", needs: "user.manage" },
    { href: "/admin/activity", label: "Activity log", icon: "activity", needs: "audit.view" },
  ] },
];

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function PanelLayout({ children }) {
  const staff = await requirePageStaff();
  const [saved, waiting] = await Promise.all([cookies(), can(staff.role, "inbox.manage") ? countNew() : 0]);
  const groups = GROUPS.map(({ title, links }) => ({
    title,
    links: links.filter((l) => can(staff.role, l.needs)).map(({ href, label, icon }) => ({ href, label, icon, count: href === "/admin/inbox" ? waiting : 0 })),
  })).filter((group) => group.links.length);
  return (
    <AdminFrame groups={groups} name={staff.name} roleLabel={ROLE_LABELS[staff.role]} mode={readMode(saved.get(MODE_COOKIE)?.value)} slim={saved.get(SLIM_COOKIE)?.value === "true"}>
      {children}
    </AdminFrame>
  );
}
