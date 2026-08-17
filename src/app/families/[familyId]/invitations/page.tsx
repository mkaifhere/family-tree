import { db, schema } from "@/db";
import { eq, desc } from "drizzle-orm";
import { InviteForm } from "@/components/invite-form";

export default async function InvitationsPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const invitations = await db.query.invitations.findMany({ where: eq(schema.invitations.familyId, familyId), orderBy: desc(schema.invitations.createdAt) });

  return (
    <div className="px-6 py-10 sm:px-10">
      <h1 className="font-display text-3xl font-medium text-ink">Invitations</h1>
      <p className="mt-1 text-sm text-ink/60">Invite relatives by email and set their access level. Since no email provider is configured here, invite links are printed to the server console — copy one from there to test acceptance.</p>

      <div className="mt-8 max-w-md paper-card p-5">
        <InviteForm familyId={familyId} />
      </div>

      <div className="mt-10">
        <h2 className="font-display text-lg font-medium text-ink">Sent invitations</h2>
        {invitations.length === 0 ? (
          <p className="mt-3 text-sm text-ink/50">No invitations sent yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {invitations.map((i) => (
              <li key={i.id} className="flex items-center justify-between py-3 text-sm">
                <span className="text-ink">{i.email}</span>
                <span className="font-mono text-xs text-ink/40">{i.role} · {i.status}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
