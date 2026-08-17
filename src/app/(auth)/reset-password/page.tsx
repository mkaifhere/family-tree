"use client";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { resetPasswordAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import Link from "next/link";
import { Suspense } from "react";

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, formAction, pending] = useActionState(resetPasswordAction, undefined);

  return (
    <div className="w-full max-w-sm">
      <Link href="/" className="font-display text-lg font-semibold text-ink">Lineage</Link>
      <h1 className="mt-6 font-display text-2xl font-medium text-ink">Choose a new password</h1>

      {!token ? (
        <p className="mt-6 text-sm text-danger">This link is missing a reset token. Request a new one.</p>
      ) : (
        <form action={formAction} className="mt-8 flex flex-col gap-4">
          <input type="hidden" name="token" value={token} />
          <Field label="New password" htmlFor="password" hint="At least 8 characters">
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Saving…" : "Save new password"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-parchment px-6">
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
