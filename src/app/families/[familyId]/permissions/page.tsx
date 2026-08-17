import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { RoleSelect } from "@/components/role-select";
import { requireUser } from "@/lib/auth";

export default async function PermissionsPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const currentUser = await requireUser();

  const memberships = await db.query.familyMemberships.findMany({ where: eq(schema.familyMemberships.familyId, familyId) });
  const users = await Promise.all(memberships.map((m) => db.query.users.findFirst({ where: eq(schema.users.id, m.userId) })));

  return (
    <div className="px-6 py-10 sm:px-10">
      <h1 className="font-display text-3xl font-medium text-ink">Permissions</h1>
      <p className="mt-1 text-sm text-ink/60">Control what each family member can see and do.</p>

      <ul className="mt-8 max-w-xl divide-y divide-line">
        {memberships.map((m, i) => {
          const u = users[i];
          if (!u) return null;
          return (
            <li key={m.id} className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium text-ink">{u.name}</p>
                <p className="text-xs text-ink/50">{u.email}</p>
              </div>
              {m.role === "owner" ? (
                <span className="font-mono text-xs uppercase tracking-wide text-brass">Owner</span>
              ) : (
                <RoleSelect familyId={familyId} userId={u.id} currentRole={m.role} disabled={u.id === currentUser.id} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
