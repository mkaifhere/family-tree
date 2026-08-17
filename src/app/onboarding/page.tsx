"use client";
import { useActionState } from "react";
import { createFamilyAction } from "@/lib/actions/family";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";

export default function OnboardingPage() {
  const [state, formAction, pending] = useActionState(createFamilyAction, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center bg-parchment px-6">
      <div className="w-full max-w-md">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass">Step one</p>
        <h1 className="mt-2 font-display text-2xl font-medium text-ink">Name your family archive</h1>
        <p className="mt-1 text-sm text-ink/60">You can invite relatives once it's set up. You'll be the owner.</p>

        <form action={formAction} className="mt-8 flex flex-col gap-4">
          <Field label="Family name" htmlFor="name" hint='e.g. "The Alvarez Family"'>
            <Input id="name" name="name" required />
          </Field>
          <Field label="Description (optional)" htmlFor="description">
            <Textarea id="description" name="description" rows={3} placeholder="A short note about your family archive" />
          </Field>
          {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Creating…" : "Create family archive"}
          </Button>
        </form>
      </div>
    </main>
  );
}
