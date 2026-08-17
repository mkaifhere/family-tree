import { requireUser } from "@/lib/auth";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function FamiliesPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/login");
  }

  const memberships = await db.query.familyMemberships.findMany({
    where: eq(schema.familyMemberships.userId, user.id),
  });
  const families = await Promise.all(
    memberships.map((m) => db.query.families.findFirst({ where: eq(schema.families.id, m.familyId) }))
  );

  if (families.length === 0) redirect("/onboarding");

  return (
    <main className="min-h-screen bg-parchment px-6 py-12">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-3xl font-medium text-ink">Your families</h1>
          <Button href="/onboarding" variant="secondary">+ New family</Button>
        </div>
        <div className="mt-8 grid gap-4">
          {families.map((f, i) => f && (
            <Link key={f.id} href={`/families/${f.id}/dashboard`} className="paper-card flex items-center justify-between p-5 hover:border-brass transition-colors">
              <div>
                <h2 className="font-display text-lg font-medium text-ink">{f.name}</h2>
                {f.description && <p className="mt-1 text-sm text-ink/60">{f.description}</p>}
              </div>
              <span className="font-mono text-xs uppercase tracking-wide text-ink/40">{memberships[i]?.role}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
