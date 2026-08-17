"use client";
import { Panel } from "@/components/panel";
import { AddMemberForm } from "@/components/add-member-form";
import { Button } from "@/components/ui/button";

export function AddMemberPanel({ familyId }: { familyId: string }) {
  return (
    <Panel title="Add a family member" trigger={<Button>+ Add member</Button>}>
      {(close) => <AddMemberForm familyId={familyId} onDone={close} />}
    </Panel>
  );
}
