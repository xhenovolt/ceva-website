import { inviteStaff, updateStaff } from "@/app/admin/actions";
import { ActionForm, Field } from "@/components/admin/fields";
import { inputClass } from "@/components/admin/styles";
import { Badge, PageHead } from "@/components/admin/ui";
import { requirePageStaff } from "@/lib/admin/page";
import { ROLE_LABELS, ROLES } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Staff" };

const ROLE_HELP = {
  VIEWER: "can look, but not change anything",
  AUTHOR: "can write drafts",
  EDITOR: "can also publish and delete",
  ADMIN: "can also change design and settings",
  SUPER_ADMIN: "can also manage staff and payment details",
};

function RoleSelect({ id, defaultValue }) {
  return (
    <select suppressHydrationWarning id={id} name="role" defaultValue={defaultValue} className={inputClass}>
      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}: {ROLE_HELP[r]}</option>)}
    </select>
  );
}

// Depends on who is signed in, so it waits for the server.
export const instant = false;

export default async function StaffPage() {
  const me = await requirePageStaff("user.manage");
  const people = await prisma.staff.findMany({ orderBy: [{ disabled: "asc" }, { name: "asc" }] });
  return (
    <div className="space-y-6">
      <PageHead title="Staff" />
      <section>
        <ul className="adm-list">
          {people.map((p) => (
            <li key={p.id} className="py-4">
              <p className="font-semibold">{p.name}{p.id === me.id && " (you)"}</p>
              <p className="break-all text-dim">{p.email}</p>
              <p className="mt-1 flex gap-1"><Badge tone="brand">{ROLE_LABELS[p.role]}</Badge>{p.disabled && <Badge tone="bad">Access turned off</Badge>}</p>
              {p.id !== me.id && (
                <details className="mt-2">
                  <summary className="cursor-pointer py-2 text-brand underline">Change access</summary>
                  <div className="max-w-xl pt-2">
                    <ActionForm action={updateStaff} submit="Save access">
                      <input suppressHydrationWarning type="hidden" name="id" value={p.id} />
                      <Field label="Role" id={`role-${p.id}`}><RoleSelect id={`role-${p.id}`} defaultValue={p.role} /></Field>
                      <Field label="Access" id={`access-${p.id}`}>
                        <select suppressHydrationWarning id={`access-${p.id}`} name="disabled" defaultValue={String(p.disabled)} className={inputClass}>
                          <option value="false">Can sign in</option>
                          <option value="true">Turned off</option>
                        </select>
                      </Field>
                    </ActionForm>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section className="adm-card max-w-xl">
        <h2 className="mb-4 text-xl font-bold">Add someone</h2>
        <ActionForm action={inviteStaff} submit="Add to staff">
          <Field label="Name" name="name" autoComplete="off" required />
          <Field label="Email address" name="email" type="email" autoComplete="off" required />
          <Field label="Role" id="invite-role"><RoleSelect id="invite-role" defaultValue="AUTHOR" /></Field>
        </ActionForm>
      </section>
    </div>
  );
}
