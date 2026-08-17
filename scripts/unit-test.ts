import { canPerform } from "../src/lib/permissions";
import { computeGenerations } from "../src/lib/tree";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error("FAILED: " + msg);
  console.log("   ok:", msg);
}

console.log("1. Permission rank checks...");
assert(canPerform("viewer", "tree.view") === true, "viewer can view tree");
assert(canPerform("viewer", "member.add") === false, "viewer cannot add member");
assert(canPerform("editor", "member.add") === true, "editor can add member");
assert(canPerform("editor", "member.delete") === false, "editor cannot delete member");
assert(canPerform("admin", "member.delete") === true, "admin can delete member");
assert(canPerform("admin", "family.manageSettings") === false, "admin cannot manage family settings");
assert(canPerform("owner", "family.manageSettings") === true, "owner can manage settings");

console.log("2. Generation layout algorithm...");
const members = [
  { id: "grandpa" }, { id: "grandma" }, { id: "dad" }, { id: "mom" }, { id: "kid" },
] as any;
const relationships = [
  { id: "r1", type: "spouse" as const, personAId: "grandpa", personBId: "grandma" },
  { id: "r2", type: "parent_child" as const, personAId: "grandpa", personBId: "dad" },
  { id: "r3", type: "spouse" as const, personAId: "dad", personBId: "mom" },
  { id: "r4", type: "parent_child" as const, personAId: "dad", personBId: "kid" },
  { id: "r5", type: "parent_child" as const, personAId: "mom", personBId: "kid" },
] as any;
const { gen } = computeGenerations(members, relationships);
assert(gen.get("grandpa") === 0, "grandpa is generation 0");
assert(gen.get("grandma") === 0, "grandma (spouse) matches generation 0");
assert(gen.get("dad") === 1, "dad is generation 1");
assert(gen.get("mom") === 1, "mom (spouse of dad) is generation 1");
assert(gen.get("kid") === 2, "kid is generation 2");

console.log("\nAll unit tests passed.");
