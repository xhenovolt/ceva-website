import Link from "next/link";
import { ActionForm, Field } from "@/components/admin/fields";
import { buttonClass, inputClass } from "@/components/admin/styles";
import { PhotoEditHere } from "@/components/admin/photo-edit";
import { Uploader } from "@/components/admin/uploader";
import { Thumb } from "@/components/admin/thumb";
import { Badge, PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { isLinked, toChoice, whyPrivate } from "@/lib/media/rules";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createFolder, restoreMedia } from "./actions";

export const metadata = { title: "Photo library" };
export const instant = false;

const PER_PAGE = 48;
const one = (value) => (typeof value === "string" ? value : "");
const VIEWS = { all: "Everything", todo: "Needs attention", trash: "Trash" };

export default async function MediaPage({ searchParams }) {
  const staff = await requirePageStaff();
  const query = await searchParams;
  const q = one(query.q).trim().slice(0, 100);
  const folder = one(query.folder);
  const view = Object.hasOwn(VIEWS, one(query.view)) ? query.view : "all";
  const page = Math.max(1, Math.min(1000, Number.parseInt(one(query.page), 10) || 1));
  const contains = { contains: q, mode: "insensitive" };
  const where = {
    AND: [
      { deletedAt: view === "trash" ? { not: null } : null },
      folder ? { folderId: folder } : {},
      q ? { OR: [{ filename: contains }, { alt: contains }, { caption: contains }] } : {},
      view === "todo" ? { mimeType: { not: "application/pdf" }, OR: [{ alt: "" }, { consent: "UNCONFIRMED" }] } : {},
    ],
  };
  const [files, total, folders] = await Promise.all([
    prisma.media.findMany({ where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
    prisma.media.count({ where }),
    prisma.folder.findMany({ orderBy: { name: "asc" } }),
  ]);
  const link = (change) => `/admin/media?${new URLSearchParams(Object.entries({ q, folder, view, ...change }).filter(([, v]) => v && v !== "all"))}`;
  const mayUpload = can(staff.role, "media.upload");

  return (
    <div className="space-y-6">
      <PageHead title="Photo library" />
      {mayUpload && <Uploader folderId={folder} />}
      <form className="adm-card flex flex-wrap items-end gap-3" role="search">
        <div className="grow basis-52"><Field label="Search" name="q" type="search" defaultValue={q} /></div>
        <div className="basis-44">
          <Field label="Folder" name="folder">
            <select suppressHydrationWarning id="folder" name="folder" defaultValue={folder} className={inputClass}>
              <option value="">All folders</option>
              {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="basis-44">
          <Field label="Show" name="view">
            <select suppressHydrationWarning id="view" name="view" defaultValue={view} className={inputClass}>
              {Object.entries(VIEWS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </Field>
        </div>
        <button suppressHydrationWarning className={buttonClass}>Show</button>
      </form>
      <p>{total === 0 ? "No files here yet." : `${total} file${total === 1 ? "" : "s"}`}</p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {files.map((file) => {
          const problem = whyPrivate(file);
          const picture = file.mimeType !== "application/pdf";
          const body = (
            <>
              {picture ? (
                <Thumb file={toChoice(file)} />
              ) : (
                <span className="flex aspect-4/3 w-full items-center justify-center bg-soft font-bold">PDF</span>
              )}
              <span className="mt-2 block break-words px-3 text-sm font-semibold">{file.mimeType.startsWith("video/") && "▶ "}{file.filename}</span>
            </>
          );
          return (
            <li key={file.id} className="overflow-hidden rounded-2xl bg-panel pb-3 shadow-(--a-shadow)">
              {view === "trash" ? body : <Link href={`/admin/media/${file.id}`} className="block hover:underline">{body}</Link>}
              <span className="mt-1 block px-3 text-sm">{problem ? <><Badge tone="warn">Private</Badge> <span className="text-dim">{problem}</span></> : <Badge tone="good">Ready to use</Badge>}</span>
              {view !== "trash" && mayUpload && picture && !file.mimeType.startsWith("video/") && !isLinked(file) && <div className="mt-2 px-3"><PhotoEditHere file={toChoice(file)} /></div>}
              {view === "trash" && can(staff.role, "media.manage") && (
                <ActionForm action={restoreMedia} submit="Restore" className="mt-2 space-y-2 px-3"><input type="hidden" name="id" value={file.id} /></ActionForm>
              )}
            </li>
          );
        })}
      </ul>
      {total > PER_PAGE && (
        <nav aria-label="Pages of files" className="flex gap-6">
          {page > 1 && <Link className="adm-btn adm-btn-soft" href={link({ page: page - 1 })}>Newer files</Link>}
          {page * PER_PAGE < total && <Link className="adm-btn adm-btn-soft" href={link({ page: page + 1 })}>Older files</Link>}
        </nav>
      )}
      {mayUpload && (
        <details className="adm-card max-w-md">
          <summary className="cursor-pointer py-2 text-brand underline">Add a folder</summary>
          <ActionForm action={createFolder} submit="Create folder"><Field label="Folder name" name="name" id="folder-name" required /></ActionForm>
        </details>
      )}
    </div>
  );
}
