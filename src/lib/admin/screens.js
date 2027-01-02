/** Every admin screen and everything staff can start, for the menu and for search. No server code here. */

export const GROUPS = [
  { title: "Home", links: [
    { href: "/admin", label: "Dashboard", icon: "home", needs: "admin.view", also: "start overview" },
    { href: "/admin/visitors", label: "Visitors", icon: "visitors", needs: "admin.view", also: "numbers analytics statistics robots countries" },
    { href: "/admin/inbox", label: "Inbox", icon: "inbox", needs: "inbox.manage", also: "messages mail contact" },
  ] },
  { title: "Content", links: [
    { href: "/admin/pages", label: "Pages", icon: "pages", needs: "admin.view", also: "templates website" },
    { href: "/admin/pictures", label: "Pictures on pages", icon: "pictures", needs: "content.draft", also: "photos videos captions gallery carousel" },
    { href: "/admin/map", label: "Map", icon: "map", needs: "content.publish", also: "place office location satellite" },
    { href: "/admin/entries?type=event", label: "Events", icon: "calendar", needs: "admin.view", also: "dates calendar" },
    { href: "/admin/entries?type=news", label: "News", icon: "entries", needs: "admin.view", also: "articles blog" },
    { href: "/admin/entries?type=album", label: "Photo albums", icon: "album", needs: "admin.view", also: "gallery" },
    { href: "/admin/entries?type=partner", label: "Partners", icon: "partners", needs: "admin.view", also: "logos organisations funders donors" },
    { href: "/admin/entries?type=story", label: "Stories, team and more", icon: "stories", needs: "admin.view", also: "documents faq questions testimonials board projects" },
    { href: "/admin/sections", label: "Shared sections", icon: "sections", needs: "admin.view", also: "blocks reuse" },
    { href: "/admin/media", label: "Photo library", icon: "media", needs: "admin.view", also: "images files consent videos pdf" },
    { href: "/admin/forms", label: "Forms", icon: "forms", needs: "form.manage", also: "contact questions" },
  ] },
  { title: "Design", links: [
    { href: "/admin/theme", label: "Theme", icon: "theme", needs: "theme.manage", also: "colours fonts dark light palette" },
    { href: "/admin/brand", label: "Logo and icon", icon: "brand", needs: "theme.manage", also: "emblem favicon" },
    { href: "/admin/menus", label: "Menus", icon: "menus", needs: "menu.manage", also: "navigation links footer" },
    { href: "/admin/announcement", label: "Campaign", icon: "announcement", needs: "content.publish", also: "pop-up announcement target raised appeal bar" },
  ] },
  { title: "Manage", links: [
    { href: "/admin/donations", label: "Donations", icon: "donations", needs: "donation.manage", also: "bank paypal money give" },
    { href: "/admin/redirects", label: "Old addresses", icon: "redirects", needs: "redirect.manage", also: "redirect links moved" },
    { href: "/admin/settings", label: "Site settings", icon: "settings", needs: "settings.manage", also: "phone whatsapp email address hours facebook cookie" },
    { href: "/admin/staff", label: "Staff", icon: "staff", needs: "user.manage", also: "people roles users invite" },
    { href: "/admin/activity", label: "Activity log", icon: "activity", needs: "audit.view", also: "history who changed" },
  ] },
];

export const MAKE = [
  { href: "/admin/entries?type=event&add=1", label: "Add an event", icon: "calendar", needs: "content.draft" },
  { href: "/admin/entries?type=news&add=1", label: "Write news", icon: "entries", needs: "content.draft" },
  { href: "/admin/entries?type=album&add=1", label: "Make a photo album", icon: "album", needs: "content.draft" },
  { href: "/admin/entries?type=partner&add=1", label: "Add a partner", icon: "partners", needs: "content.draft" },
  { href: "/admin/pages#add", label: "Add a page", icon: "pages", needs: "content.draft" },
  { href: "/admin/media", label: "Upload photos", icon: "media", needs: "media.upload" },
  { href: "/admin/pictures", label: "Change pictures", icon: "pictures", needs: "content.draft" },
];

const plain = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/** The screens and actions that match every typed word, with matches in the name first. */
export function matchScreens(list, typed) {
  const words = plain(typed).split(/\s+/).filter(Boolean);
  return list
    .filter((s) => words.every((word) => plain(`${s.label} ${s.also ?? ""}`).includes(word)))
    .sort((a, b) => words.every((w) => plain(b.label).includes(w)) - words.every((w) => plain(a.label).includes(w)));
}
