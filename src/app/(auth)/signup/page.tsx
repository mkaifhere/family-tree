"use client";
import { useActionState } from "react";
import { signupAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import Link from "next/link";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signupAction, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center bg-parchment px-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="font-display text-lg font-semibold text-ink">Lineage</Link>
        <h1 className="mt-6 font-display text-2xl font-medium text-ink">Start your family archive</h1>
        <p className="mt-1 text-sm text-ink/60">You'll be the owner of this family's space.</p>

        <form action={formAction} className="mt-8 flex flex-col gap-4">
          <Field label="Full name" htmlFor="name">
            <Input id="name" name="name" required autoComplete="name" />
          </Field>
          <Field label="Email" htmlFor="email">
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 8 characters">
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>

          {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}

          <Button type="submit" disabled={pending} className="mt-2 w-full">
            {pending ? "Creating account…" : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-ink/60">
          Already have an account? <Link href="/login" className="text-brass hover:underline">Log in</Link>
        </p>
      </div>
    </main>
  );
}
