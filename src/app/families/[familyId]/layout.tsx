import { requireUser } from "@/lib/auth";
import { getMembership } from "@/lib/permissions";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";

const NAV = [
  { href: "dashboard", label: "Dashboard" },
  { href: "tree", label: "Family tree" },
  { href: "timeline", label: "Timeline" },
  { href: "events", label: "Events" },
  { href: "media", label: "Media" },
  { href: "invitations", label: "Invitations", minRole: "admin" as const },
  { href: "permissions", label: "Permissions", minRole: "admin" as const },
  { href: "settings", label: "Settings", minRole: "owner" as const },
];

const RANK = { viewer: 0, member: 1, editor: 2, admin: 3, owner: 4 };

export default async function FamilyLayout({ children, params }: { children: React.ReactNode; params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/login");
  }

  const membership = await getMembership(user.id, familyId);
  if (!membership) notFound(); // do not reveal existence of families the user cannot access

  const family = await db.query.families.findFirst({ where: eq(schema.families.id, familyId) });
  if (!family) notFound();

  return (
    <div className="min-h-screen bg-parchment lg:flex">
      <aside className="border-b border-line bg-parchment-deep/50 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <div>
            <Link href="/families" className="font-mono text-[11px] uppercase tracking-wide text-ink/40 hover:text-brass">← All families</Link>
            <h1 className="mt-1 font-display text-lg font-medium text-ink truncate max-w-[180px]">{family.name}</h1>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible lg:px-3">
          {NAV.filter((n) => !n.minRole || RANK[membership.role as keyof typeof RANK] >= RANK[n.minRole]).map((n) => (
            <Link
              key={n.href}
              href={`/families/${familyId}/${n.href}`}
              className="whitespace-nowrap rounded-md px-3 py-2 text-sm text-ink/70 hover:bg-white hover:text-ink"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden px-5 py-4 lg:block">
          <p className="font-mono text-[11px] uppercase tracking-wide text-ink/40">{user.name} · {membership.role}</p>
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
