"use server";

import { db, schema } from "@/db";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { eventSchema } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { logAudit } from "./family";

export async function createEventAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const memberIds = formData.getAll("memberIds").map(String).filter(Boolean);
  const parsed = eventSchema.safeParse({
    familyId: formData.get("familyId"),
    type: formData.get("type"),
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    eventDate: formData.get("eventDate"),
    location: formData.get("location") || undefined,
    memberIds,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { familyId, memberIds: mIds, ...rest } = parsed.data;

  await assertPermission(user.id, familyId, "event.create");

  const [event] = await db.insert(schema.events).values({ familyId, createdById: user.id, ...rest }).returning();

  if (mIds && mIds.length) {
    await db.insert(schema.eventMembers).values(mIds.map((memberId) => ({ eventId: event.id, memberId })));
  }

  await logAudit(familyId, user.id, "event.create", "event", event.id);
  revalidatePath(`/families/${familyId}/events`);
  revalidatePath(`/families/${familyId}/timeline`);
  return { error: undefined, eventId: event.id };
}

export async function deleteEventAction(familyId: string, eventId: string) {
  const user = await requireUser();
  await assertPermission(user.id, familyId, "event.create");
  await db.delete(schema.events).where(and(eq(schema.events.id, eventId), eq(schema.events.familyId, familyId)));
  revalidatePath(`/families/${familyId}/events`);
  revalidatePath(`/families/${familyId}/timeline`);
}
