import Link from "next/link";
import { MessageList } from "@/components/admin/message-list";
import { buttonClass, inputClass } from "@/components/admin/styles";
import { Empty, PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { VIEWS } from "@/lib/forms/store";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Inbox" };
export const instant = false;

const SIZE = 20;

export default async function InboxPage({ searchParams }) {
  const staff = await requirePageStaff("inbox.manage");
  const query = await searchParams;
  const view = Object.hasOwn(VIEWS, query.view ?? "") ? query.view : "new";
  const formId = typeof query.form === "string" ? query.form : "";
  const page = Math.min(Math.max(Number.parseInt(query.page, 10) || 1, 1), 1000);
  const ofForm = formId ? { formId } : {};
  const [messages, forms, ...counts] = await Promise.all([
    prisma.submission.findMany({ where: { ...VIEWS[view].where, ...ofForm }, include: { form: { select: { name: true } } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * SIZE, take: SIZE }),
    prisma.form.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    ...Object.values(VIEWS).map((v) => prisma.submission.count({ where: { ...v.where, ...ofForm } })),
  ]);
  const count = Object.fromEntries(Object.keys(VIEWS).map((key, i) => [key, counts[i]]));
  const address = (more) => `/admin/inbox?${new URLSearchParams({ view, ...(formId && { form: formId }), ...more })}`;
  return (
    <div className="space-y-6">
      <PageHead title="Inbox" />
      <nav aria-label="Messages" className="adm-tabs">
        {Object.entries(VIEWS).map(([key, { label }]) => <Link key={key} href={address({ view: key })} aria-current={key === view ? "page" : undefined} className="adm-tab">{label} ({count[key]})</Link>)}
      </nav>
      {forms.length > 1 && (
        <form className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="view" value={view} />
          <label className="font-semibold">Form
            <select suppressHydrationWarning name="form" defaultValue={formId} className={`${inputClass} font-normal`}>
              <option value="">All forms</option>
              {forms.map((form) => <option key={form.id} value={form.id}>{form.name}</option>)}
            </select>
          </label>
          <button suppressHydrationWarning className={buttonClass}>Show</button>
        </form>
      )}
      {messages.length ? <MessageList messages={messages} mayErase={can(staff.role, "personal-data.manage")} /> : <Empty>{view === "new" ? "No new messages." : "Nothing here."}</Empty>}
      <div className="flex flex-wrap gap-5">
        {page > 1 && <Link href={address({ page: page - 1 })} className="adm-btn adm-btn-ghost">Newer</Link>}
        {page * SIZE < count[view] && <Link href={address({ page: page + 1 })} className="adm-btn adm-btn-ghost">Older</Link>}
      </div>
      {can(staff.role, "personal-data.manage") && count.all > 0 && (
        <p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a file, not a page */}
          <a href={`/api/inbox/export${formId ? `?form=${encodeURIComponent(formId)}` : ""}`} download className="text-brand underline">Download as a spreadsheet (CSV)</a>. It holds people’s private details, so keep it safe and delete it when you are done.
        </p>
      )}
    </div>
  );
}
