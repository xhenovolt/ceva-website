import { SetPasswordForm } from "@/components/admin/auth-forms";

export const metadata = { title: "Set your password" };

export default function SetPasswordPage() {
  return (
    <>
      <h1 className="mb-3 text-3xl font-bold">Set your password</h1>
      <p className="mb-6">Use this the first time you sign in, or if you have forgotten your password. We will email you a code.</p>
      <SetPasswordForm />
    </>
  );
}
