import { LoginForm } from "@/components/admin/auth-forms";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }) {
  const { ready } = await searchParams;
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Staff sign in</h1>
      {ready && <p role="status" className="mb-5 border-l-4 border-green-700 bg-green-50 px-3 py-2 text-green-900">Your password is set. Sign in with it now.</p>}
      <LoginForm />
    </>
  );
}
