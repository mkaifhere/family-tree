import { db, schema } from "@/db";
import { and, eq } from "drizzle-orm";

export type TreeMember = typeof schema.familyMembers.$inferSelect;
export type TreeRelationship = typeof schema.relationships.$inferSelect;

export async function getTreeData(familyId: string) {
  const [members, relationships] = await Promise.all([
    db.query.familyMembers.findMany({ where: and(eq(schema.familyMembers.familyId, familyId), eq(schema.familyMembers.isArchived, false)) }),
    db.query.relationships.findMany({ where: eq(schema.relationships.familyId, familyId) }),
  ]);
  return { members, relationships };
}

/** Assigns each member a generation number (0 = root ancestors) via BFS from parent_child edges. */
export function computeGenerations(members: TreeMember[], relationships: TreeRelationship[]) {
  const parentChild = relationships.filter((r) => r.type === "parent_child");
  const childToParents = new Map<string, string[]>();
  const parentToChildren = new Map<string, string[]>();
  parentChild.forEach((r) => {
    childToParents.set(r.personBId, [...(childToParents.get(r.personBId) ?? []), r.personAId]);
    parentToChildren.set(r.personAId, [...(parentToChildren.get(r.personAId) ?? []), r.personBId]);
  });

  const gen = new Map<string, number>();
  const roots = members.filter((m) => !childToParents.has(m.id));
  roots.forEach((r) => gen.set(r.id, 0));

  // propagate generation downward, spouse pairs share a generation
  const spouseOf = new Map<string, string[]>();
  relationships.filter((r) => r.type === "spouse").forEach((r) => {
    spouseOf.set(r.personAId, [...(spouseOf.get(r.personAId) ?? []), r.personBId]);
    spouseOf.set(r.personBId, [...(spouseOf.get(r.personBId) ?? []), r.personAId]);
  });

  let changed = true;
  let guard = 0;
  while (changed && guard < 50) {
    changed = false;
    guard++;
    for (const m of members) {
      const parents = childToParents.get(m.id) ?? [];
      if (parents.length > 0) {
        const parentGens = parents.map((p) => gen.get(p)).filter((g): g is number => g !== undefined);
        if (parentGens.length > 0) {
          const target = Math.max(...parentGens) + 1;
          if (gen.get(m.id) !== target) {
            gen.set(m.id, target);
            changed = true;
          }
        }
      }
      const spouses = spouseOf.get(m.id) ?? [];
      const myGen = gen.get(m.id);
      if (myGen !== undefined) {
        for (const s of spouses) {
          if (gen.get(s) !== myGen) {
            gen.set(s, myGen);
            changed = true;
          }
        }
      }
    }
  }
  // anyone still unassigned (disconnected) goes to generation 0
  members.forEach((m) => { if (!gen.has(m.id)) gen.set(m.id, 0); });

  const byGen = new Map<number, TreeMember[]>();
  members.forEach((m) => {
    const g = gen.get(m.id)!;
    byGen.set(g, [...(byGen.get(g) ?? []), m]);
  });

  return { gen, byGen, childToParents, parentToChildren, spouseOf };
}
