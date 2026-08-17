import { db, schema } from "@/db";
import { eq, desc } from "drizzle-orm";
import { CreateEventPanel } from "@/components/create-event-panel";

const TYPE_LABEL: Record<string, string> = {
  birth: "Birth", wedding: "Wedding", anniversary: "Anniversary", death: "Death", graduation: "Graduation",
  gathering: "Family gathering", trip: "Trip", cultural: "Cultural / religious", custom: "Event",
};

export default async function EventsPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const [events, members] = await Promise.all([
    db.query.events.findMany({ where: eq(schema.events.familyId, familyId), orderBy: desc(schema.events.eventDate) }),
    db.query.familyMembers.findMany({ where: eq(schema.familyMembers.familyId, familyId) }),
  ]);

  return (
    <div className="px-6 py-10 sm:px-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-medium text-ink">Events</h1>
        <CreateEventPanel familyId={familyId} members={members} />
      </div>

      {events.length === 0 ? (
        <p className="mt-10 text-sm text-ink/50">No events yet. Record a birth, wedding, gathering, or anything worth remembering.</p>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {events.map((e) => (
            <li key={e.id} className="paper-card p-4">
              <p className="font-mono text-[11px] uppercase tracking-wide text-brass">{TYPE_LABEL[e.type]}</p>
              <h3 className="mt-1 font-display text-lg font-medium text-ink">{e.title}</h3>
              <p className="mt-1 text-xs text-ink/50">{e.eventDate}{e.location ? ` · ${e.location}` : ""}</p>
              {e.description && <p className="mt-2 text-sm text-ink/70">{e.description}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
