"use client";
import { updateMemberRoleAction } from "@/lib/actions/family";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function RoleSelect({ familyId, userId, currentRole, disabled }: { familyId: string; userId: string; currentRole: string; disabled?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <select
      defaultValue={currentRole}
      disabled={disabled || pending}
      onChange={(e) => startTransition(async () => {
        await updateMemberRoleAction(familyId, userId, e.target.value as "admin" | "editor" | "member" | "viewer");
        router.refresh();
      })}
      className="rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink disabled:opacity-50"
    >
      <option value="viewer">Viewer</option>
      <option value="member">Member</option>
      <option value="editor">Editor</option>
      <option value="admin">Admin</option>
    </select>
  );
}
