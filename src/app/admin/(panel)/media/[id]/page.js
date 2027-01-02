import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Field } from "@/components/admin/fields";
import { buttonClass, inputClass } from "@/components/admin/styles";
import { PhotoEditHere } from "@/components/admin/photo-edit";
import { FocalPicker } from "@/components/admin/focal-picker";
import { requirePageStaff } from "@/lib/admin/page";
import { CONSENT_LABELS, isLinked, isVideo, coverUrl, mediaUrl, toChoice, whyPrivate } from "@/lib/media/rules";
import { findUses } from "@/lib/media/store";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { saveMedia, trashMedia } from "../actions";

export const metadata = { title: "File details" };
export const instant = false;

export default async function MediaDetailPage({ params }) {
  const staff = await requirePageStaff();
  const { id } = await params;
  const file = await prisma.media.findFirst({ where: { id, deletedAt: null } });
  if (!file) notFound();
  const [uses, folders] = await Promise.all([findUses(id), prisma.folder.findMany({ orderBy: { name: "asc" } })]);
  const picture = file.mimeType !== "application/pdf";
  const film = isVideo(file);
  const problem = whyPrivate(file);
  const mayEdit = can(staff.role, "media.upload");
  const mayManage = can(staff.role, "media.manage");

  return (
    <div className="adm-grid">
      <div>
        <Link href="/admin/media" className="text-sm font-semibold text-brand hover:underline">← Back to media</Link>
        <h1 className="mt-2 break-words text-2xl font-bold md:text-3xl">{file.filename}</h1>
        <p className={`mt-2 border-l-4 px-3 py-2 ${problem ? "border-warn bg-warn-soft" : "border-good bg-good-soft"}`}>
          {problem ? `Visitors cannot see this file. ${problem}` : "Visitors can see this file."}
        </p>
      </div>
      {picture && !film && mayEdit && (
        <div className="adm-wide">
          {isLinked(file) ? <p className="text-dim">This photo stays on another website, so it cannot be edited here. To edit it, save it to your device and upload it.</p>
            : <PhotoEditHere file={toChoice(file)} className={buttonClass} label="Edit this photo" />}
          {!isLinked(file) && <p className="mt-2 text-sm text-dim">Crop, light and colour, remove the background, make it bigger, take things out, add words. The original is always kept.</p>}
        </div>
      )}
      {film && <video src={mediaUrl(id)} poster={coverUrl(toChoice(file))} controls preload="metadata" className="max-h-[28rem] w-full rounded-2xl bg-black" />}
      {!picture && <p><a href={mediaUrl(id)} target="_blank" rel="noreferrer" className="text-brand underline">Open the PDF</a></p>}
      {mayEdit ? (
        <ActionForm action={saveMedia} submit="Save details" className="adm-card space-y-5">
          <input type="hidden" name="id" value={id} />
          {picture && !film ? (
            <FocalPicker key={file.updatedAt.getTime()} src={mediaUrl(id, { w: 960, v: file.updatedAt.getTime() })} width={file.width} height={file.height} focalX={file.focalX} focalY={file.focalY} />
          ) : (
            <><input type="hidden" name="focalX" value="0.5" /><input type="hidden" name="focalY" value="0.5" /></>
          )}
          <Field label={picture ? "Description for people who cannot see it" : "Description"} help={picture ? "Say what is happening, for example: Women at a savings group meeting under a tree. Do not name children." : undefined} name="alt" defaultValue={file.alt} maxLength={250} />
          <Field label="Caption" help="Optional. Shown under the picture." name="caption" defaultValue={file.caption ?? ""} maxLength={500} />
          <Field label="Folder" name="folderId">
            <select suppressHydrationWarning id="folderId" name="folderId" defaultValue={file.folderId ?? ""} className={inputClass}>
              <option value="">No folder</option>
              {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </Field>
          {picture && (mayManage ? (
            <Field label="Consent" help="For a child, a parent or guardian must have agreed, and CEVA must keep the record. If you are unsure, leave it as not confirmed." name="consent">
              <select suppressHydrationWarning id="consent" name="consent" aria-describedby="consent-help" defaultValue={file.consent} className={inputClass}>
                {Object.entries(CONSENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          ) : <p>Consent: {CONSENT_LABELS[file.consent]}. An Editor can change this.</p>)}
        </ActionForm>
      ) : <p>{file.alt || "No description yet."}</p>}
      <section className="adm-card">
        <h2 className="text-xl font-bold">Where this is used</h2>
        {uses.length ? <ul className="list-disc pl-5">{uses.map((u) => <li key={`${u.kind}-${u.id}`}>{u.kind}: {u.title}</li>)}</ul> : <p>Nowhere yet.</p>}
      </section>
      {mayManage && !uses.length && (
        <details className="adm-card">
          <summary className="cursor-pointer py-2 text-bad underline">Move to trash</summary>
          <p className="mb-3">You can restore it from the trash.</p>
          <ActionForm quiet action={trashMedia} submit="Move to trash"><input type="hidden" name="id" value={id} /></ActionForm>
        </details>
      )}
    </div>
  );
}
