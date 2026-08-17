"use client";
import { useActionState, useState } from "react";
import { forgotPasswordAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: Awaited<ReturnType<typeof forgotPasswordAction>>, fd: FormData) => {
    const res = await forgotPasswordAction(prev, fd);
    setSubmitted(true);
    return res;
  }, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center bg-parchment px-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-lg font-semibold text-ink">Lineage</Link>
        <h1 className="mt-6 font-display text-2xl font-medium text-ink">Reset your password</h1>

        {submitted ? (
          <p className="mt-6 text-sm text-ink/70">
            If an account exists for that email, we've sent a link to reset the password. Check the server logs
            for the reset link (no email provider is configured in this environment).
          </p>
        ) : (
          <form action={formAction} className="mt-8 flex flex-col gap-4">
            <Field label="Email" htmlFor="email">
              <Input id="email" name="email" type="email" required autoComplete="email" />
            </Field>
            {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
            <Button type="submit" disabled={pending} className="w-full">
              {pending ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        )}

        <p className="mt-6 text-sm text-ink/60">
          <Link href="/login" className="text-brass hover:underline">Back to log in</Link>
        </p>
      </div>
    </main>
  );
}
