"use server";

import { db, schema } from "@/db";
import { and, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { assertPermission, getMembership } from "@/lib/permissions";
import { createFamilySchema, inviteSchema } from "@/lib/validation";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";

function slugify(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + nanoid(6);
}

export async function createFamilyAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const parsed = createFamilySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };

  const [family] = await db
    .insert(schema.families)
    .values({
      name: parsed.data.name,
      description: parsed.data.description,
      slug: slugify(parsed.data.name),
      ownerId: user.id,
    })
    .returning();

  await db.insert(schema.familyMemberships).values({
    familyId: family.id,
    userId: user.id,
    role: "owner",
  });

  await logAudit(family.id, user.id, "family.create", "family", family.id);
  redirect(`/families/${family.id}/dashboard`);
}

export async function inviteMemberAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const parsed = inviteSchema.safeParse({
    familyId: formData.get("familyId"),
    email: formData.get("email"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { familyId, email, role } = parsed.data;

  await assertPermission(user.id, familyId, "family.invite");

  const token = nanoid(32);
  await db.insert(schema.invitations).values({
    familyId,
    email: email.toLowerCase(),
    role,
    token,
    invitedById: user.id,
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
  });

  console.log(`[FAMILY INVITE] ${email} invited to family ${familyId}: /invitations/accept?token=${token}`);
  await logAudit(familyId, user.id, "invitation.create", "invitation", token, { email, role });
  revalidatePath(`/families/${familyId}/invitations`);
  return { error: undefined, success: true };
}

export async function acceptInvitationAction(token: string) {
  const user = await requireUser();
  const invite = await db.query.invitations.findFirst({ where: eq(schema.invitations.token, token) });
  if (!invite || invite.status !== "pending" || new Date(invite.expiresAt) < new Date()) {
    return { error: "This invitation is invalid or has expired." };
  }
  if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
    return { error: "This invitation was sent to a different email address." };
  }

  const existing = await getMembership(user.id, invite.familyId);
  if (!existing) {
    await db.insert(schema.familyMemberships).values({
      familyId: invite.familyId,
      userId: user.id,
      role: invite.role,
    });
  }
  await db.update(schema.invitations).set({ status: "accepted" }).where(eq(schema.invitations.id, invite.id));
  redirect(`/families/${invite.familyId}/dashboard`);
}

export async function updateMemberRoleAction(familyId: string, targetUserId: string, newRole: "admin" | "editor" | "member" | "viewer") {
  const user = await requireUser();
  await assertPermission(user.id, familyId, "family.managePermissions");

  await db
    .update(schema.familyMemberships)
    .set({ role: newRole })
    .where(and(eq(schema.familyMemberships.familyId, familyId), eq(schema.familyMemberships.userId, targetUserId)));

  await logAudit(familyId, user.id, "membership.roleChange", "user", targetUserId, { newRole });
  revalidatePath(`/families/${familyId}/permissions`);
}

export async function updateFamilyAction(_prev: unknown, formData: FormData) {
  const user = await requireUser();
  const familyId = String(formData.get("familyId"));
  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  if (!name) return { error: "Family name is required." };

  await assertPermission(user.id, familyId, "family.manageSettings");

  await db.update(schema.families).set({ name, description: description || null, updatedAt: new Date().toISOString() }).where(eq(schema.families.id, familyId));
  await logAudit(familyId, user.id, "family.update", "family", familyId);
  revalidatePath(`/families/${familyId}/settings`);
  return { error: undefined, success: true };
}

export async function logAudit(familyId: string, userId: string, action: string, targetType: string, targetId?: string, metadata?: Record<string, unknown>) {
  await db.insert(schema.auditLog).values({
    familyId,
    userId,
    action,
    targetType,
    targetId,
    metadata: metadata ? JSON.stringify(metadata) : null,
  });
}
