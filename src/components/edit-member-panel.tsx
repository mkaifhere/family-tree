"use client";
import { Panel } from "@/components/panel";
import { EditMemberForm } from "@/components/edit-member-form";
import { Button } from "@/components/ui/button";

type Member = {
  id: string; familyId: string; firstName: string; lastName: string | null; gender: string;
  birthDate: string | null; deathDate: string | null; isLiving: boolean; birthplace: string | null;
  occupation: string | null; education: string | null; email: string | null; phone: string | null; bio: string | null;
};

export function EditMemberPanel({ familyId, member }: { familyId: string; member: Member }) {
  return (
    <Panel title="Edit profile" trigger={<Button variant="secondary">Edit</Button>}>
      {(close) => <EditMemberForm familyId={familyId} member={member} onDone={close} />}
    </Panel>
  );
}
