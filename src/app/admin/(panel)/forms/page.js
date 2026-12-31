import Link from "next/link";
import { FormList, NewForm } from "@/components/admin/form-list";
import { PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { listForms } from "@/lib/forms/store";

export const metadata = { title: "Forms" };
export const instant = false;

export default async function FormsPage() {
  await requirePageStaff("form.manage");
  const forms = await listForms();
  return (
    <div className="space-y-6">
      <PageHead title="Forms">Ask visitors for a message, an offer to help or a story. Answers arrive in the <Link href="/admin/inbox" className="text-brand underline">inbox</Link>.</PageHead>
      <FormList forms={forms} />
      <NewForm />
    </div>
  );
}
