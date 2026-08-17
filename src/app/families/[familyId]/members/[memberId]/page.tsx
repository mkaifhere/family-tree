import { db, schema } from "@/db";
import { and, eq, or } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getSiblings } from "@/lib/actions/members";
import { EditMemberPanel } from "@/components/edit-member-panel";

export default async function MemberProfilePage({ params }: { params: Promise<{ familyId: string; memberId: string }> }) {
  const { familyId, memberId } = await params;

  const member = await db.query.familyMembers.findFirst({ where: and(eq(schema.familyMembers.id, memberId), eq(schema.familyMembers.familyId, familyId)) });
  if (!member) notFound();

  const relationships = await db.query.relationships.findMany({
    where: and(eq(schema.relationships.familyId, familyId), or(eq(schema.relationships.personAId, memberId), eq(schema.relationships.personBId, memberId))),
  });

  const parentIds = relationships.filter((r) => r.type === "parent_child" && r.personBId === memberId).map((r) => r.personAId);
  const childIds = relationships.filter((r) => r.type === "parent_child" && r.personAId === memberId).map((r) => r.personBId);
  const spouseIds = relationships.filter((r) => r.type === "spouse").map((r) => (r.personAId === memberId ? r.personBId : r.personAId));

  const allIds = [...new Set([...parentIds, ...childIds, ...spouseIds])];
  const related = allIds.length ? await db.query.familyMembers.findMany({ where: and(eq(schema.familyMembers.familyId, familyId)) }) : [];
  const byId = new Map(related.map((m) => [m.id, m]));
  const siblings = await getSiblings(familyId, memberId);

  const events = await db.query.eventMembers.findMany({ where: eq(schema.eventMembers.memberId, memberId) });
  const eventRecords = events.length ? await Promise.all(events.map((e) => db.query.events.findFirst({ where: eq(schema.events.id, e.eventId) }))) : [];

  const mediaTags = await db.query.mediaTags.findMany({ where: eq(schema.mediaTags.memberId, memberId) });
  const mediaRecords = mediaTags.length ? await Promise.all(mediaTags.map((t) => db.query.media.findFirst({ where: eq(schema.media.id, t.mediaId) }))) : [];

  return (
    <div className="px-6 py-10 sm:px-10">
      <Link href={`/families/${familyId}/tree`} className="font-mono text-xs uppercase tracking-wide text-ink/40 hover:text-brass">← Back to tree</Link>

      <div className="mt-4 flex items-start justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-line font-display text-2xl text-ink/60 overflow-hidden">
            {member.photoUrl ? <img src={member.photoUrl} alt="" className="h-full w-full object-cover" /> : member.firstName[0]}
          </div>
          <div>
            <h1 className="font-display text-3xl font-medium text-ink">{member.firstName} {member.lastName}</h1>
            <p className="mt-1 text-sm text-ink/60">
              {member.birthDate ?? "Birth date unknown"}{member.deathDate ? ` – ${member.deathDate}` : member.isLiving ? " · Living" : ""}
              {member.birthplace ? ` · ${member.birthplace}` : ""}
            </p>
          </div>
        </div>
        <EditMemberPanel familyId={familyId} member={member} />
      </div>

      {member.bio && <p className="mt-6 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-ink/80">{member.bio}</p>}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Detail label="Occupation" value={member.occupation} />
        <Detail label="Education" value={member.education} />
        <Detail label="Email" value={member.email} />
        <Detail label="Phone" value={member.phone} />
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <RelSection title="Parents" ids={parentIds} byId={byId} familyId={familyId} />
        <RelSection title="Spouse / Partner" ids={spouseIds} byId={byId} familyId={familyId} />
        <RelSection title="Children" ids={childIds} byId={byId} familyId={familyId} />
        <RelSection title="Siblings" ids={siblings.map((s) => s.id)} byId={new Map(siblings.map((s) => [s.id, s]))} familyId={familyId} />
      </div>

      {eventRecords.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-lg font-medium text-ink">Events</h2>
          <ul className="mt-3 divide-y divide-line">
            {eventRecords.map((e) => e && (
              <li key={e.id} className="flex justify-between py-2 text-sm"><span className="text-ink">{e.title}</span><span className="font-mono text-xs text-ink/40">{e.eventDate}</span></li>
            ))}
          </ul>
        </div>
      )}

      {mediaRecords.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-lg font-medium text-ink">Photos & media</h2>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {mediaRecords.map((m) => m && m.type === "photo" && (
              <div key={m.id} className="aspect-square overflow-hidden rounded bg-line">
                <img src={m.url} alt={m.title ?? ""} className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-wide text-ink/40">{label}</p>
      <p className="text-sm text-ink">{value}</p>
    </div>
  );
}

function RelSection({ title, ids, byId, familyId }: { title: string; ids: string[]; byId: Map<string, { id: string; firstName: string; lastName: string | null }>; familyId: string }) {
  return (
    <div className="paper-card p-5">
      <h2 className="font-display text-base font-medium text-ink">{title}</h2>
      {ids.length === 0 ? (
        <p className="mt-2 text-sm text-ink/40">None recorded</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {ids.map((id) => {
            const p = byId.get(id);
            if (!p) return null;
            return (
              <li key={id}>
                <Link href={`/families/${familyId}/members/${id}`} className="rounded-full border border-line bg-white px-3 py-1 text-sm text-ink hover:border-brass">
                  {p.firstName} {p.lastName}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
