import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import Link from "next/link";

export default async function ProfilePage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-parchment px-6 py-12">
      <div className="mx-auto max-w-md">
        <Link href="/families" className="font-mono text-xs uppercase tracking-wide text-ink/40 hover:text-brass">← Your families</Link>
        <h1 className="mt-4 font-display text-2xl font-medium text-ink">Your profile</h1>
        <div className="mt-6 paper-card p-5">
          <p className="text-sm text-ink/50">Name</p>
          <p className="text-ink">{user.name}</p>
          <p className="mt-3 text-sm text-ink/50">Email</p>
          <p className="text-ink">{user.email}</p>
          <p className="mt-3 text-sm text-ink/50">Email verified</p>
          <p className="text-ink">{user.emailVerified ? "Yes" : "No"}</p>
        </div>
        <div className="mt-6">
          <LogoutButton />
        </div>
      </div>
    </main>
  );
}
