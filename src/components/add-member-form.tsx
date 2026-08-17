"use client";
import { useActionState } from "react";
import { createMemberAction } from "@/lib/actions/members";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useRouter } from "next/navigation";

export function AddMemberForm({ familyId, onDone }: { familyId: string; onDone?: () => void }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(async (prev: unknown, fd: FormData) => {
    const res = await createMemberAction(prev, fd);
    if (!res?.error) { router.refresh(); onDone?.(); }
    return res;
  }, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={familyId} />
      <div className="grid grid-cols-2 gap-4">
        <Field label="First name" htmlFor="firstName"><Input id="firstName" name="firstName" required /></Field>
        <Field label="Last name" htmlFor="lastName"><Input id="lastName" name="lastName" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Gender" htmlFor="gender">
          <Select id="gender" name="gender" defaultValue="unknown">
            <option value="unknown">Prefer not to say</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Living?" htmlFor="isLiving">
          <label className="flex h-[42px] items-center gap-2 text-sm text-ink">
            <input type="checkbox" id="isLiving" name="isLiving" defaultChecked className="h-4 w-4" /> Currently living
          </label>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date of birth" htmlFor="birthDate"><Input id="birthDate" name="birthDate" type="date" /></Field>
        <Field label="Date of death" htmlFor="deathDate"><Input id="deathDate" name="deathDate" type="date" /></Field>
      </div>
      <Field label="Birthplace" htmlFor="birthplace"><Input id="birthplace" name="birthplace" /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Occupation" htmlFor="occupation"><Input id="occupation" name="occupation" /></Field>
        <Field label="Education" htmlFor="education"><Input id="education" name="education" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Email" htmlFor="email"><Input id="email" name="email" type="email" /></Field>
        <Field label="Phone" htmlFor="phone"><Input id="phone" name="phone" /></Field>
      </div>
      <Field label="Biography" htmlFor="bio"><Textarea id="bio" name="bio" rows={3} /></Field>

      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Adding…" : "Add family member"}</Button>
    </form>
  );
}
