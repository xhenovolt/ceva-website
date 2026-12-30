import Link from "next/link";
import { FormList, NewForm } from "@/components/admin/form-list";
import { requirePageStaff } from "@/lib/admin/page";
import { listForms } from "@/lib/forms/store";

export const metadata = { title: "Forms" };
export const instant = false;

export default async function FormsPage() {
  await requirePageStaff("form.manage");
  const forms = await listForms();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Forms</h1>
      <p>Ask visitors for a message, an offer to help or a story. Answers arrive in the <Link href="/admin/inbox" className="text-blue-800 underline">inbox</Link>.</p>
      <FormList forms={forms} />
      <NewForm />
    </div>
  );
}
