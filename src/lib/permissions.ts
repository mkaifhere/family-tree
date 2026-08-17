import { db, schema } from "@/db";
import { and, eq } from "drizzle-orm";

export type Role = "owner" | "admin" | "editor" | "member" | "viewer";

const ROLE_RANK: Record<Role, number> = {
  viewer: 0,
  member: 1,
  editor: 2,
  admin: 3,
  owner: 4,
};

export type Action =
  | "tree.view"
  | "member.add"
  | "member.edit"
  | "member.delete"
  | "media.upload"
  | "media.delete"
  | "event.create"
  | "family.invite"
  | "family.managePermissions"
  | "family.manageSettings";

// Minimum role required for each action. Server-enforced, never trust the client.
const ACTION_MIN_ROLE: Record<Action, Role> = {
  "tree.view": "viewer",
  "member.add": "editor",
  "member.edit": "editor",
  "member.delete": "admin",
  "media.upload": "member",
  "media.delete": "editor",
  "event.create": "member",
  "family.invite": "admin",
  "family.managePermissions": "admin",
  "family.manageSettings": "owner",
};

/** Fetch the caller's membership row for a family. Returns null if not a member (=> no access). */
export async function getMembership(userId: string, familyId: string) {
  return db.query.familyMemberships.findFirst({
    where: and(
      eq(schema.familyMemberships.userId, userId),
      eq(schema.familyMemberships.familyId, familyId)
    ),
  });
}

/** Throws if the user lacks the family membership + role required for the action. Call this at the top of every server action / route handler that touches family data. */
export async function assertPermission(userId: string, familyId: string, action: Action) {
  const membership = await getMembership(userId, familyId);
  if (!membership) {
    throw new Error("FORBIDDEN: not a member of this family");
  }
  const required = ACTION_MIN_ROLE[action];
  if (ROLE_RANK[membership.role as Role] < ROLE_RANK[required]) {
    throw new Error(`FORBIDDEN: action '${action}' requires role '${required}', caller has '${membership.role}'`);
  }
  return membership;
}

export function canPerform(role: Role, action: Action) {
  return ROLE_RANK[role] >= ROLE_RANK[ACTION_MIN_ROLE[action]];
}
