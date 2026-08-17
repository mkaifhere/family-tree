import { db, schema } from "@/db";
import { eq, asc } from "drizzle-orm";

export default async function TimelinePage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const events = await db.query.events.findMany({ where: eq(schema.events.familyId, familyId), orderBy: asc(schema.events.eventDate) });

  const byYear = new Map<string, typeof events>();
  events.forEach((e) => {
    const year = e.eventDate.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), e]);
  });

  return (
    <div className="px-6 py-10 sm:px-10">
      <h1 className="font-display text-3xl font-medium text-ink">Family timeline</h1>

      {events.length === 0 ? (
        <p className="mt-10 text-sm text-ink/50">No events recorded yet. Create events to build your family's timeline.</p>
      ) : (
        <div className="relative mt-10 ml-3 border-l border-line pl-8">
          {[...byYear.entries()].map(([year, yearEvents]) => (
            <div key={year} className="relative mb-10">
              <div className="absolute -left-[41px] top-0 h-3 w-3 rounded-full bg-brass" />
              <h2 className="font-display text-xl font-medium text-ink">{year}</h2>
              <ul className="mt-3 space-y-3">
                {yearEvents.map((e) => (
                  <li key={e.id} className="paper-card p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wide text-ink/40">{e.eventDate}{e.location ? ` · ${e.location}` : ""}</p>
                    <p className="mt-1 font-medium text-ink">{e.title}</p>
                    {e.description && <p className="mt-1 text-sm text-ink/60">{e.description}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
