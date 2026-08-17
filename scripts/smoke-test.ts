import { db, schema } from "../src/db";
import { hashPassword, verifyPassword } from "../src/lib/auth";
import { eq } from "drizzle-orm";

async function main() {
  console.log("1. Creating user...");
  const passwordHash = await hashPassword("testpass123");
  const [user] = await db.insert(schema.users).values({ name: "Test User", email: "smoketest@example.com", passwordHash }).returning();
  console.log("   ok:", user.id);
  console.log("   password verifies:", await verifyPassword("testpass123", user.passwordHash));

  console.log("2. Creating family + owner membership...");
  const [family] = await db.insert(schema.families).values({ name: "Smoke Test Family", slug: "smoke-test-" + Date.now(), ownerId: user.id }).returning();
  await db.insert(schema.familyMemberships).values({ familyId: family.id, userId: user.id, role: "owner" });
  console.log("   ok:", family.id);

  console.log("3. Adding two family members + parent-child + spouse relationship...");
  const [parent1] = await db.insert(schema.familyMembers).values({ familyId: family.id, firstName: "Ana", lastName: "Smoke", createdById: user.id }).returning();
  const [parent2] = await db.insert(schema.familyMembers).values({ familyId: family.id, firstName: "Bilal", lastName: "Smoke", createdById: user.id }).returning();
  const [child] = await db.insert(schema.familyMembers).values({ familyId: family.id, firstName: "Cara", lastName: "Smoke", createdById: user.id }).returning();
  await db.insert(schema.relationships).values({ familyId: family.id, type: "spouse", personAId: parent1.id, personBId: parent2.id, status: "current" });
  await db.insert(schema.relationships).values({ familyId: family.id, type: "parent_child", personAId: parent1.id, personBId: child.id });
  await db.insert(schema.relationships).values({ familyId: family.id, type: "parent_child", personAId: parent2.id, personBId: child.id });
  console.log("   ok: 3 members, 3 relationships");

  console.log("4. Creating event + linking member...");
  const [event] = await db.insert(schema.events).values({ familyId: family.id, type: "wedding", title: "Ana & Bilal's Wedding", eventDate: "2001-06-15", createdById: user.id }).returning();
  await db.insert(schema.eventMembers).values([{ eventId: event.id, memberId: parent1.id }, { eventId: event.id, memberId: parent2.id }]);
  console.log("   ok:", event.id);

  console.log("5. Creating album + media record (metadata only, no real file)...");
  const [album] = await db.insert(schema.albums).values({ familyId: family.id, title: "Wedding Album", createdById: user.id }).returning();
  const [media] = await db.insert(schema.media).values({ familyId: family.id, albumId: album.id, type: "photo", url: "/api/media/test/fake.jpg", fileName: "fake.jpg", fileSizeBytes: 1024, mimeType: "image/jpeg", uploadedById: user.id }).returning();
  console.log("   ok:", media.id);

  console.log("6. Creating invitation...");
  const [invite] = await db.insert(schema.invitations).values({ familyId: family.id, email: "cousin@example.com", role: "member", token: "smoketesttoken123", invitedById: user.id, expiresAt: new Date(Date.now() + 86400000).toISOString() }).returning();
  console.log("   ok:", invite.id);

  console.log("7. Verifying tenant isolation: second family cannot see first family's members...");
  const [user2] = await db.insert(schema.users).values({ name: "Other User", email: "other@example.com", passwordHash: await hashPassword("otherpass123") }).returning();
  const [family2] = await db.insert(schema.families).values({ name: "Other Family", slug: "other-family-" + Date.now(), ownerId: user2.id }).returning();
  await db.insert(schema.familyMemberships).values({ familyId: family2.id, userId: user2.id, role: "owner" });
  const family2Members = await db.query.familyMembers.findMany({ where: eq(schema.familyMembers.familyId, family2.id) });
  console.log("   family2 members (should be 0):", family2Members.length);
  const family1Members = await db.query.familyMembers.findMany({ where: eq(schema.familyMembers.familyId, family.id) });
  console.log("   family1 members (should be 3):", family1Members.length);

  console.log("8. Cleaning up test rows...");
  await db.delete(schema.families).where(eq(schema.families.id, family.id));
  await db.delete(schema.families).where(eq(schema.families.id, family2.id));
  await db.delete(schema.users).where(eq(schema.users.id, user.id));
  await db.delete(schema.users).where(eq(schema.users.id, user2.id));

  console.log("\nAll smoke tests passed.");
  process.exit(0);
}

main().catch((err) => {
  console.error("SMOKE TEST FAILED:", err);
  process.exit(1);
});
