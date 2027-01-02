/** What waits for someone, most urgent first. No server code here, so it is easy to test. */

const DAY = 86_400_000;
const many = (n, one, more) => (n === 1 ? `1 ${one}` : `${n} ${more}`);
const names = (list) => (list.length > 3 ? `${list.slice(0, 2).join(", ")} and ${list.length - 2} more` : list.join(", "));

/**
 * Each part is left out (null or undefined) when this person may not do anything about it.
 * @param {{ waiting?: number, changed?: {title: string, href: string}[], drafts?: {title: string, href: string}[], photos?: number, missing?: string[], campaign?: any }} found
 */
export function whatWaits({ waiting, changed, drafts, photos, missing, campaign }, now = Date.now()) {
  const list = [];
  if (waiting) list.push({ href: "/admin/inbox", icon: "inbox", tone: "bad", label: `Read ${many(waiting, "new message", "new messages")}`, note: "From the forms on the website" });
  if (campaign?.on && campaign.until) {
    const left = Date.parse(campaign.until) - now;
    if (left > 0 && left < 7 * DAY) list.push({ href: "/admin/announcement", icon: "announcement", tone: "warn", label: `The campaign ends ${left < DAY ? "within a day" : `in ${many(Math.ceil(left / DAY), "day", "days")}`}`, note: "Give it more time, or plan the next one" });
    if (left <= 0) list.push({ href: "/admin/announcement", icon: "announcement", tone: "warn", label: "The campaign is over", note: "Visitors no longer see it" });
  }
  if (changed?.length) list.push({ href: changed.length === 1 ? changed[0].href : "/admin/pages?show=changed", icon: "edit", tone: "warn", label: `Publish changes to ${many(changed.length, "page", "pages")}`, note: names(changed.map((p) => p.title)) });
  if (photos) list.push({ href: "/admin/media?view=todo", icon: "media", tone: "warn", label: `Check ${many(photos, "photo", "photos")}`, note: "A description or a decision about consent is missing" });
  if (missing?.length) list.push({ href: "/admin/settings", icon: "settings", tone: "warn", label: "Complete the contact details", note: `Missing: ${names(missing)}` });
  if (drafts?.length) list.push({ href: drafts.length === 1 ? drafts[0].href : "/admin/pages?show=draft", icon: "pages", label: `Finish ${many(drafts.length, "draft", "drafts")}`, note: names(drafts.map((p) => p.title)) });
  return list;
}
