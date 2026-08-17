"use client";
import { Panel } from "@/components/panel";
import { AddRelationshipForm } from "@/components/add-relationship-form";
import { Button } from "@/components/ui/button";

type Member = { id: string; firstName: string; lastName: string | null };

export function AddRelationshipPanel({ familyId, members }: { familyId: string; members: Member[] }) {
  return (
    <Panel title="Connect two people" trigger={<Button variant="secondary">Add relationship</Button>}>
      {(close) => <AddRelationshipForm familyId={familyId} members={members} onDone={close} />}
    </Panel>
  );
}
