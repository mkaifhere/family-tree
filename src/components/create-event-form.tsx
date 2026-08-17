"use client";
import { useActionState } from "react";
import { createEventAction } from "@/lib/actions/events";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useRouter } from "next/navigation";

type Member = { id: string; firstName: string; lastName: string | null };

export function CreateEventForm({ familyId, members, onDone }: { familyId: string; members: Member[]; onDone?: () => void }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(async (prev: unknown, fd: FormData) => {
    const res = await createEventAction(prev, fd);
    if (!res?.error) { router.refresh(); onDone?.(); }
    return res;
  }, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="familyId" value={familyId} />
      <Field label="Event type" htmlFor="type">
        <Select id="type" name="type" defaultValue="gathering">
          <option value="birth">Birth</option>
          <option value="wedding">Wedding</option>
          <option value="anniversary">Anniversary</option>
          <option value="death">Death</option>
          <option value="graduation">Graduation</option>
          <option value="gathering">Family gathering</option>
          <option value="trip">Trip</option>
          <option value="cultural">Cultural / religious</option>
          <option value="custom">Other</option>
        </Select>
      </Field>
      <Field label="Title" htmlFor="title"><Input id="title" name="title" required /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Date" htmlFor="eventDate"><Input id="eventDate" name="eventDate" type="date" required /></Field>
        <Field label="Location" htmlFor="location"><Input id="location" name="location" /></Field>
      </div>
      <Field label="Description" htmlFor="description"><Textarea id="description" name="description" rows={3} /></Field>
      {members.length > 0 && (
        <Field label="Related family members" htmlFor="memberIds">
          <select id="memberIds" name="memberIds" multiple className="h-28 w-full rounded-md border border-line bg-white px-3 py-2 text-sm">
            {members.map((m) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
          </select>
        </Field>
      )}
      {state?.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Create event"}</Button>
    </form>
  );
}
