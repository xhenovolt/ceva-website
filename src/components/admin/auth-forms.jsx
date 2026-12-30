"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { buttonClass, Field, Notice } from "./fields";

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
      <button className={buttonClass} disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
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
      <button className={buttonClass} disabled={pending}>{pending ? "Please wait…" : sent ? "Save password" : "Email me a code"}</button>
      <p><Link href="/admin/login" className="text-blue-800 underline">Back to sign in</Link></p>
    </form>
  );
}
