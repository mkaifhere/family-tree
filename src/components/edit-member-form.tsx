"use client";
import { useActionState } from "react";
import { updateMemberAction, archiveMemberAction } from "@/lib/actions/members";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useRouter } from "next/navigation";

type Member = {
  id: string; familyId: string; firstName: string; lastName: string | null; gender: string;
  birthDate: string | null; deathDate: string | null; isLiving: boolean; birthplace: string | null;
  occupation: string | null; education: string | null; email: string | null; phone: string | null; bio: string | null;
};

export function EditMemberForm({ familyId, member, onDone }: { familyId: string; member: Member; onDone?: () => void }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(async (prev: unknown, fd: FormData) => {
    const res = await updateMemberAction(prev, fd);
    if (!res?.error) { router.refresh(); onDone?.(); }
    return res;
  }, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={familyId} />
      <input type="hidden" name="memberId" value={member.id} />
      <div className="grid grid-cols-2 gap-4">
        <Field label="First name" htmlFor="firstName"><Input id="firstName" name="firstName" defaultValue={member.firstName} required /></Field>
        <Field label="Last name" htmlFor="lastName"><Input id="lastName" name="lastName" defaultValue={member.lastName ?? ""} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Gender" htmlFor="gender">
          <Select id="gender" name="gender" defaultValue={member.gender}>
            <option value="unknown">Prefer not to say</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Living?" htmlFor="isLiving">
          <label className="flex h-[42px] items-center gap-2 text-sm text-ink">
            <input type="checkbox" id="isLiving" name="isLiving" defaultChecked={member.isLiving} className="h-4 w-4" /> Currently living
          </label>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date of birth" htmlFor="birthDate"><Input id="birthDate" name="birthDate" type="date" defaultValue={member.birthDate ?? ""} /></Field>
        <Field label="Date of death" htmlFor="deathDate"><Input id="deathDate" name="deathDate" type="date" defaultValue={member.deathDate ?? ""} /></Field>
      </div>
      <Field label="Birthplace" htmlFor="birthplace"><Input id="birthplace" name="birthplace" defaultValue={member.birthplace ?? ""} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Occupation" htmlFor="occupation"><Input id="occupation" name="occupation" defaultValue={member.occupation ?? ""} /></Field>
        <Field label="Education" htmlFor="education"><Input id="education" name="education" defaultValue={member.education ?? ""} /></Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Email" htmlFor="email"><Input id="email" name="email" type="email" defaultValue={member.email ?? ""} /></Field>
        <Field label="Phone" htmlFor="phone"><Input id="phone" name="phone" defaultValue={member.phone ?? ""} /></Field>
      </div>
      <Field label="Biography" htmlFor="bio"><Textarea id="bio" name="bio" rows={3} defaultValue={member.bio ?? ""} /></Field>

      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      <div className="flex items-center justify-between">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
        <button
          type="button"
          onClick={async () => { if (confirm(`Archive ${member.firstName}? They'll be hidden from the tree but not permanently deleted.`)) { await archiveMemberAction(familyId, member.id); router.refresh(); onDone?.(); } }}
          className="text-sm text-danger hover:underline"
        >
          Archive member
        </button>
      </div>
    </form>
  );
}
