import { db, schema } from "@/db";
import { eq, and, desc } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import Link from "next/link";

function monthDay(dateStr: string) {
  const d = new Date(dateStr);
  return { m: d.getUTCMonth(), day: d.getUTCDate() };
}

function daysUntilNextOccurrence(dateStr: string) {
  const today = new Date();
  const { m, day } = monthDay(dateStr);
  let next = new Date(Date.UTC(today.getUTCFullYear(), m, day));
  const todayUTC = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  if (next < todayUTC) next = new Date(Date.UTC(today.getUTCFullYear() + 1, m, day));
  return Math.round((next.getTime() - todayUTC.getTime()) / 86400000);
}

export default async function DashboardPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;

  const [members, events, media, relationships] = await Promise.all([
    db.query.familyMembers.findMany({ where: and(eq(schema.familyMembers.familyId, familyId), eq(schema.familyMembers.isArchived, false)) }),
    db.query.events.findMany({ where: eq(schema.events.familyId, familyId), orderBy: desc(schema.events.eventDate), limit: 5 }),
    db.query.media.findMany({ where: eq(schema.media.familyId, familyId), orderBy: desc(schema.media.createdAt), limit: 6 }),
    db.query.relationships.findMany({ where: and(eq(schema.relationships.familyId, familyId), eq(schema.relationships.type, "parent_child")) }),
  ]);

  // rough generation count: longest parent->child chain depth
  const childToParents = new Map<string, string[]>();
  relationships.forEach((r) => childToParents.set(r.personBId, [...(childToParents.get(r.personBId) ?? []), r.personAId]));
  function depth(id: string, seen = new Set<string>()): number {
    if (seen.has(id)) return 0;
    seen.add(id);
    const parents = childToParents.get(id) ?? [];
    if (parents.length === 0) return 1;
    return 1 + Math.max(...parents.map((p) => depth(p, seen)));
  }
  const generations = members.length ? Math.max(...members.map((m) => depth(m.id))) : 0;

  const upcomingBirthdays = members
    .filter((m) => m.birthDate && m.isLiving)
    .map((m) => ({ member: m, days: daysUntilNextOccurrence(m.birthDate!) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 5);

  const recentMembers = [...members].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 5);

  return (
    <div className="px-6 py-10 sm:px-10">
      <div className="ring-grain -mt-10 -mx-6 h-24 sm:-mx-10" />
      <h1 className="font-display text-3xl font-medium text-ink">Dashboard</h1>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Members" value={members.length} />
        <Stat label="Generations" value={generations} />
        <Stat label="Events" value={events.length} />
        <Stat label="Media items" value={media.length} />
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button href={`/families/${familyId}/tree?add=1`}>+ Add family member</Button>
        <Button href={`/families/${familyId}/events?new=1`} variant="secondary">+ Create event</Button>
        <Button href={`/families/${familyId}/media?upload=1`} variant="secondary">+ Upload memory</Button>
        <Button href={`/families/${familyId}/invitations`} variant="secondary">+ Invite family</Button>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="paper-card p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-medium text-ink">Recent events</h2>
          {events.length === 0 ? (
            <EmptyRow text="No events recorded yet." />
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {events.map((e) => (
                <li key={e.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-ink">{e.title}</span>
                  <span className="font-mono text-xs text-ink/40">{e.eventDate}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="paper-card p-5">
          <h2 className="font-display text-lg font-medium text-ink">Upcoming birthdays</h2>
          {upcomingBirthdays.length === 0 ? (
            <EmptyRow text="No birthdays on record." />
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {upcomingBirthdays.map(({ member, days }) => (
                <li key={member.id} className="flex items-center justify-between py-2.5 text-sm">
                  <Link href={`/families/${familyId}/members/${member.id}`} className="text-ink hover:text-brass">
                    {member.firstName} {member.lastName}
                  </Link>
                  <span className="font-mono text-xs text-ink/40">{days === 0 ? "Today" : `${days}d`}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="paper-card p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-medium text-ink">Recently added members</h2>
          {recentMembers.length === 0 ? (
            <EmptyRow text="No family members yet — start by adding yourself." />
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {recentMembers.map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                  <Link href={`/families/${familyId}/members/${m.id}`} className="text-ink hover:text-brass">
                    {m.firstName} {m.lastName}
                  </Link>
                  <span className="text-xs text-ink/40">{m.birthplace ?? "—"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="paper-card p-5">
          <h2 className="font-display text-lg font-medium text-ink">Recent uploads</h2>
          {media.length === 0 ? (
            <EmptyRow text="No memories uploaded yet." />
          ) : (
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {media.map((m) => (
                <li key={m.id} className="aspect-square overflow-hidden rounded bg-line">
                  {m.type === "photo" && <img src={m.url} alt={m.title ?? m.fileName} className="h-full w-full object-cover" />}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="paper-card p-4">
      <p className="font-display text-3xl font-medium text-ink">{value}</p>
      <p className="mt-1 font-mono text-xs uppercase tracking-wide text-ink/50">{label}</p>
    </div>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <p className="mt-3 text-sm text-ink/50">{text}</p>;
}
