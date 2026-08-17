"use client";
import { useActionState, useState } from "react";
import { createRelationshipAction } from "@/lib/actions/members";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";
import { useRouter } from "next/navigation";

type Member = { id: string; firstName: string; lastName: string | null };

export function AddRelationshipForm({ familyId, members, onDone }: { familyId: string; members: Member[]; onDone?: () => void }) {
  const router = useRouter();
  const [type, setType] = useState<"parent_child" | "spouse">("parent_child");
  const [state, formAction, pending] = useActionState(async (prev: unknown, fd: FormData) => {
    const res = await createRelationshipAction(prev, fd);
    if (!res?.error) { router.refresh(); onDone?.(); }
    return res;
  }, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={familyId} />
      <Field label="Relationship type" htmlFor="type">
        <Select id="type" name="type" value={type} onChange={(e) => setType(e.target.value as "parent_child" | "spouse")}>
          <option value="parent_child">Parent → Child</option>
          <option value="spouse">Spouse / Partner</option>
        </Select>
      </Field>
      <Field label={type === "parent_child" ? "Parent" : "Person A"} htmlFor="personAId">
        <Select id="personAId" name="personAId" required>
          {members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
        </Select>
      </Field>
      <Field label={type === "parent_child" ? "Child" : "Person B"} htmlFor="personBId">
        <Select id="personBId" name="personBId" required>
          {members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
        </Select>
      </Field>
      {type === "spouse" && (
        <Field label="Status" htmlFor="status">
          <Select id="status" name="status" defaultValue="current">
            <option value="current">Current</option>
            <option value="divorced">Divorced</option>
            <option value="widowed">Widowed</option>
            <option value="separated">Separated</option>
          </Select>
        </Field>
      )}
      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Create relationship"}</Button>
    </form>
  );
}
