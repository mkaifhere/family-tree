"use client";
import { useActionState } from "react";
import { updateFamilyAction } from "@/lib/actions/family";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";

export function UpdateFamilyForm({ family }: { family: { id: string; name: string; description: string | null } }) {
  const [state, formAction, pending] = useActionState(updateFamilyAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={family.id} />
      <Field label="Family name" htmlFor="name"><Input id="name" name="name" defaultValue={family.name} required /></Field>
      <Field label="Description" htmlFor="description"><Textarea id="description" name="description" rows={3} defaultValue={family.description ?? ""} /></Field>
      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      {state?.success && <p className="text-sm text-moss" role="status">Saved.</p>}
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
    </form>
  );
}
