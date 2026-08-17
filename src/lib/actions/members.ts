"use server";

import { db, schema } from "@/db";
import { and, eq, or } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { assertPermission } from "@/lib/permissions";
import { memberSchema, relationshipSchema } from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { logAudit } from "./family";

export async function createMemberAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const familyId = String(formData.get("familyId"));
  const parsed = memberSchema.safeParse({
    familyId,
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName") || undefined,
    gender: formData.get("gender") || "unknown",
    birthDate: formData.get("birthDate") || undefined,
    deathDate: formData.get("deathDate") || undefined,
    isLiving: formData.get("isLiving") === "on",
    birthplace: formData.get("birthplace") || undefined,
    occupation: formData.get("occupation") || undefined,
    education: formData.get("education") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    bio: formData.get("bio") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  await assertPermission(user.id, familyId, "member.add");

  const [member] = await db
    .insert(schema.familyMembers)
    .values({ ...parsed.data, email: parsed.data.email || null, createdById: user.id })
    .returning();

  await logAudit(familyId, user.id, "member.create", "family_member", member.id);
  revalidatePath(`/families/${familyId}/tree`);
  return { error: undefined, memberId: member.id };
}

export async function updateMemberAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const memberId = String(formData.get("memberId"));
  const familyId = String(formData.get("familyId"));
  const parsed = memberSchema.partial().safeParse({
    firstName: formData.get("firstName") || undefined,
    lastName: formData.get("lastName") || undefined,
    gender: formData.get("gender") || undefined,
    birthDate: formData.get("birthDate") || undefined,
    deathDate: formData.get("deathDate") || undefined,
    isLiving: formData.get("isLiving") === "on",
    birthplace: formData.get("birthplace") || undefined,
    occupation: formData.get("occupation") || undefined,
    education: formData.get("education") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    bio: formData.get("bio") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  await assertPermission(user.id, familyId, "member.edit");

  await db
    .update(schema.familyMembers)
    .set({ ...parsed.data, updatedAt: new Date().toISOString() })
    .where(and(eq(schema.familyMembers.id, memberId), eq(schema.familyMembers.familyId, familyId)));

  await logAudit(familyId, user.id, "member.update", "family_member", memberId);
  revalidatePath(`/families/${familyId}/tree`);
  revalidatePath(`/families/${familyId}/members/${memberId}`);
  return { error: undefined };
}

export async function archiveMemberAction(familyId: string, memberId: string) {
  const user = await requireUser();
  await assertPermission(user.id, familyId, "member.delete");

  await db
    .update(schema.familyMembers)
    .set({ isArchived: true })
    .where(and(eq(schema.familyMembers.id, memberId), eq(schema.familyMembers.familyId, familyId)));

  await logAudit(familyId, user.id, "member.archive", "family_member", memberId);
  revalidatePath(`/families/${familyId}/tree`);
}

export async function createRelationshipAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const parsed = relationshipSchema.safeParse({
    familyId: formData.get("familyId"),
    type: formData.get("type"),
    personAId: formData.get("personAId"),
    personBId: formData.get("personBId"),
    status: formData.get("status") || undefined,
    startDate: formData.get("startDate") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { familyId, type, personAId, personBId } = parsed.data;

  if (personAId === personBId) return { error: "A person cannot have a relationship with themselves." };

  await assertPermission(user.id, familyId, "member.edit");

  // Both members must belong to this family (tenant isolation)
  const [a, b] = await Promise.all([
    db.query.familyMembers.findFirst({ where: and(eq(schema.familyMembers.id, personAId), eq(schema.familyMembers.familyId, familyId)) }),
    db.query.familyMembers.findFirst({ where: and(eq(schema.familyMembers.id, personBId), eq(schema.familyMembers.familyId, familyId)) }),
  ]);
  if (!a || !b) return { error: "Both people must belong to this family." };

  if (type === "spouse") {
    // avoid duplicate in either order
    const existing = await db.query.relationships.findFirst({
      where: and(
        eq(schema.relationships.familyId, familyId),
        eq(schema.relationships.type, "spouse"),
        or(
          and(eq(schema.relationships.personAId, personAId), eq(schema.relationships.personBId, personBId)),
          and(eq(schema.relationships.personAId, personBId), eq(schema.relationships.personBId, personAId))
        )
      ),
    });
    if (existing) return { error: "This spouse relationship already exists." };
  }

  await db.insert(schema.relationships).values(parsed.data);
  await logAudit(familyId, user.id, "relationship.create", "relationship", `${personAId}-${personBId}`);
  revalidatePath(`/families/${familyId}/tree`);
  return { error: undefined };
}

export async function deleteRelationshipAction(familyId: string, relationshipId: string) {
  const user = await requireUser();
  await assertPermission(user.id, familyId, "member.edit");
  await db.delete(schema.relationships).where(and(eq(schema.relationships.id, relationshipId), eq(schema.relationships.familyId, familyId)));
  revalidatePath(`/families/${familyId}/tree`);
}

/** Derive siblings for a member: other children sharing at least one parent. Never stored — always computed. */
export async function getSiblings(familyId: string, memberId: string) {
  const parentRels = await db.query.relationships.findMany({
    where: and(eq(schema.relationships.familyId, familyId), eq(schema.relationships.type, "parent_child"), eq(schema.relationships.personBId, memberId)),
  });
  const parentIds = parentRels.map((r) => r.personAId);
  if (parentIds.length === 0) return [];

  const allChildRels = await db.query.relationships.findMany({
    where: and(eq(schema.relationships.familyId, familyId), eq(schema.relationships.type, "parent_child")),
  });
  const siblingIds = new Set(
    allChildRels.filter((r) => parentIds.includes(r.personAId) && r.personBId !== memberId).map((r) => r.personBId)
  );
  if (siblingIds.size === 0) return [];

  return db.query.familyMembers.findMany({
    where: and(eq(schema.familyMembers.familyId, familyId)),
  }).then((members) => members.filter((m) => siblingIds.has(m.id)));
}
