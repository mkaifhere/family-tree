"use client";
import { useActionState } from "react";
import { inviteMemberAction } from "@/lib/actions/family";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";

export function InviteForm({ familyId }: { familyId: string }) {
  const [state, formAction, pending] = useActionState(inviteMemberAction, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={familyId} />
      <Field label="Email address" htmlFor="email"><Input id="email" name="email" type="email" required /></Field>
      <Field label="Role" htmlFor="role">
        <Select id="role" name="role" defaultValue="member">
          <option value="viewer">Viewer — can view only</option>
          <option value="member">Member — can add media & events</option>
          <option value="editor">Editor — can add & edit members</option>
          <option value="admin">Admin — can manage invitations & permissions</option>
        </Select>
      </Field>
      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      {state?.success && <p className="text-sm text-moss" role="status">Invitation sent.</p>}
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send invitation"}</Button>
    </form>
  );
}
