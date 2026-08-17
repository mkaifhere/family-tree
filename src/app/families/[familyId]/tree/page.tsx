import { getTreeData, computeGenerations } from "@/lib/tree";
import { TreeCanvas } from "@/components/tree-canvas";
import { AddMemberPanel } from "@/components/add-member-panel";
import { AddRelationshipPanel } from "@/components/add-relationship-panel";

export default async function TreePage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const { members, relationships } = await getTreeData(familyId);
  const { gen } = computeGenerations(members, relationships);

  return (
    <div className="relative">
      <div className="absolute left-4 top-4 z-10 flex gap-2">
        <AddMemberPanel familyId={familyId} />
        {members.length >= 2 && <AddRelationshipPanel familyId={familyId} members={members} />}
      </div>

      {members.length === 0 ? (
        <div className="flex h-[calc(100vh-56px)] flex-col items-center justify-center gap-3 text-center lg:h-screen">
          <p className="font-display text-xl text-ink">Your tree is empty</p>
          <p className="max-w-sm text-sm text-ink/60">Add the first family member — often yourself, or the family's earliest known ancestor — to begin building the tree.</p>
        </div>
      ) : (
        <TreeCanvas familyId={familyId} members={members} relationships={relationships} generations={gen} />
      )}
    </div>
  );
}
