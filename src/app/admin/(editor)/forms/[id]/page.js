import "@/components/blocks/blocks.css";
import "@/components/site/site.css";
import { notFound } from "next/navigation";
import { FormStudio } from "@/components/admin/form-studio";
import { requirePageStaff } from "@/lib/admin/page";
import { getTheme } from "@/lib/design";
import { getFormWork } from "@/lib/forms/store";

export const metadata = { title: "Edit form" };
export const instant = false;

export default async function EditFormPage({ params }) {
  await requirePageStaff("form.manage");
  const [work, theme] = await Promise.all([getFormWork((await params).id), getTheme()]);
  if (!work) notFound();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: theme.css }} />
      <FormStudio work={work} />
    </>
  );
}
