"use client";
import { useActionState } from "react";
import { loginAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import Link from "next/link";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center bg-parchment px-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-lg font-semibold text-ink">Lineage</Link>
        <h1 className="mt-6 font-display text-2xl font-medium text-ink">Welcome back</h1>
        <p className="mt-1 text-sm text-ink/60">Log in to continue your family's record.</p>

        <form action={formAction} className="mt-8 flex flex-col gap-4">
          <Field label="Email" htmlFor="email">
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Password" htmlFor="password">
            <Input id="password" name="password" type="password" required autoComplete="current-password" />
          </Field>

          {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}

          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-xs text-ink/50 hover:text-brass">Forgot password?</Link>
          </div>

          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Logging in…" : "Log in"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-ink/60">
          New here? <Link href="/signup" className="text-brass hover:underline">Create an archive</Link>
        </p>
      </div>
    </main>
  );
}
