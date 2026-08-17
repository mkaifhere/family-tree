"use client";
import { Panel } from "@/components/panel";
import { CreateEventForm } from "@/components/create-event-form";
import { Button } from "@/components/ui/button";

type Member = { id: string; firstName: string; lastName: string | null };

export function CreateEventPanel({ familyId, members }: { familyId: string; members: Member[] }) {
  return (
    <Panel title="Create an event" trigger={<Button>+ Create event</Button>}>
      {(close) => <CreateEventForm familyId={familyId} members={members} onDone={close} />}
    </Panel>
  );
}
