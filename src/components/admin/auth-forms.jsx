"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { Field, Notice } from "./fields";
import { buttonClass } from "./styles";

const OFFLINE = "We could not reach the login service. Check your connection and try again.";

/** Runs an auth call and turns every failure into a plain message. */
async function attempt(call, messages = {}) {
  try {
    const { error } = await call();
    if (!error) return null;
    if (error.status === 429) return "Too many tries. Wait a few minutes, then try again.";
    return messages[error.code] ?? messages.default ?? OFFLINE;
  } catch (error) {
    return messages[error?.code] ?? messages.default ?? OFFLINE;
  }
}

export function GoogleButton() {
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    const { origin } = window.location;
    const problem = await attempt(() =>
      authClient.signIn.social({
        provider: "google",
        callbackURL: `${origin}/admin`,
        errorCallbackURL: `${origin}/admin/login`,
      }),
    );
    // On success the browser is already leaving for Google.
    if (problem) {
      setState({ ok: false, message: problem });
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <button suppressHydrationWarning type="button" onClick={signIn} disabled={pending} className="flex min-h-11 w-full items-center justify-center gap-3 rounded border border-slate-500 bg-white px-4 py-2 font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60">
        <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.5 13.7 17.8 9.5 24 9.5z" />
          <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
          <path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 9.8 24c0-1.6.3-3.1.8-4.6l-8-6.2A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.2z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
        </svg>
        {pending ? "Opening Google…" : "Continue with Google"}
      </button>
      <Notice state={state} />
    </div>
  );
}

export function LoginForm() {
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    const problem = await attempt(
      () => authClient.signIn.email({ email: form.get("email"), password: form.get("password") }),
      { INVALID_EMAIL_OR_PASSWORD: "That email address and password do not match." },
    );
    if (!problem) return window.location.assign("/admin");
    setState({ ok: false, message: problem });
    setPending(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Email address" name="email" type="email" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      <Notice state={state} />
      <button suppressHydrationWarning className={buttonClass} disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p><Link href="/admin/set-password" className="text-blue-800 underline">Set or reset your password</Link></p>
    </form>
  );
}

export function SetPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [state, setState] = useState(null);
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setState(null);
    if (!sent) {
      const address = String(form.get("email")).trim().toLowerCase();
      const problem = await attempt(() => authClient.emailOtp.sendVerificationOtp({ email: address, type: "forget-password" }));
      if (problem) setState({ ok: false, message: problem });
      else {
        setEmail(address);
        setSent(true);
        // The same words whether or not the address is known, so nobody can probe for staff.
        setState({ ok: true, message: "If that address belongs to a staff member, a code is on its way. Check spam too." });
      }
    } else if (form.get("password") !== form.get("confirm")) {
      setState({ ok: false, message: "The two passwords do not match." });
    } else {
      const problem = await attempt(
        () => authClient.emailOtp.resetPassword({ email, otp: String(form.get("otp")).trim(), password: form.get("password") }),
        { default: "That code is wrong or has expired. Reload this page to get a new one." },
      );
      if (!problem) return window.location.assign("/admin/login?ready=1");
      setState({ ok: false, message: problem });
    }
    setPending(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {!sent ? (
        <Field key="email" label="Your staff email address" name="email" type="email" autoComplete="username" required />
      ) : (
        <>
          <Field key="otp" label="Code from the email" name="otp" inputMode="numeric" autoComplete="one-time-code" required />
          <Field key="password" label="New password" help="At least 12 characters. Three or four unrelated words work well." name="password" type="password" minLength={12} autoComplete="new-password" required />
          <Field key="confirm" label="New password again" name="confirm" type="password" minLength={12} autoComplete="new-password" required />
        </>
      )}
      <Notice state={state} />
      <button suppressHydrationWarning className={buttonClass} disabled={pending}>{pending ? "Please wait…" : sent ? "Save password" : "Email me a code"}</button>
      <p><Link href="/admin/login" className="text-blue-800 underline">Back to sign in</Link></p>
    </form>
  );
}
