import { Suspense } from "react";
import { GoogleButton, LoginForm } from "@/components/admin/auth-forms";

export const metadata = { title: "Sign in" };

const ERRORS = {
  not_staff:
    "That account is not on the staff list, or its access is turned off. Ask a Super Admin to add you, or sign in with a different account.",
  account_not_linked:
    "Google could not be matched to your staff account yet. Choose “Set or reset your password” below, finish the steps once, then try Google again.",
  access_denied: "Google sign-in was cancelled.",
};

async function Messages({ searchParams }) {
  const { ready, error } = await searchParams;
  const problem = error && (Object.hasOwn(ERRORS, error) ? ERRORS[error] : "Google sign-in did not finish. Please try again.");
  if (problem) return <p role="alert" className="mb-5 border-l-4 border-red-700 bg-red-50 px-3 py-2 text-red-900">{problem}</p>;
  if (ready) return <p role="status" className="mb-5 border-l-4 border-green-700 bg-green-50 px-3 py-2 text-green-900">Your password is set. Sign in with it now.</p>;
  return null;
}

export default function LoginPage({ searchParams }) {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Staff sign in</h1>
      <Suspense>
        <Messages searchParams={searchParams} />
      </Suspense>
      <GoogleButton />
      <p className="my-6 border-t border-slate-300 pt-6 font-semibold">Or use your password</p>
      <LoginForm />
    </>
  );
}
