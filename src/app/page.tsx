import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect("/families");

  return (
    <main className="min-h-screen bg-parchment">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
          <RingMark /> Lineage
        </div>
        <nav className="flex items-center gap-3">
          <Button variant="ghost" href="/login">Log in</Button>
          <Button variant="primary" href="/signup">Start your archive</Button>
        </nav>
      </header>

      <section className="relative mx-auto max-w-6xl px-6 pt-16 pb-24">
        <div className="absolute inset-0 -z-10 ring-grain" />
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-brass">A private record, kept well</p>
        <h1 className="mt-4 max-w-3xl font-display text-5xl font-medium leading-[1.1] text-ink sm:text-6xl">
          Every family keeps a story.<br />Now it has a proper home.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-ink/70">
          Lineage is a private, invite-only archive for your family tree, photographs, documents, and the
          events worth remembering — built for the people who actually knew each other, not the public internet.
        </p>
        <div className="mt-8 flex gap-3">
          <Button href="/signup" className="px-6 py-3 text-base">Create your family archive</Button>
          <Button href="/login" variant="secondary" className="px-6 py-3 text-base">I have an invitation</Button>
        </div>
      </section>

      <section className="border-y border-line bg-parchment-deep/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-16 sm:grid-cols-3">
          <Feature n="Ⅰ" title="One tree, many hands" body="Invite parents, siblings, and cousins with the right level of access — from viewing only to full editing." />
          <Feature n="Ⅱ" title="Photographs & documents" body="Keep scanned certificates, portraits, and home videos organized by album and tagged to the people in them." />
          <Feature n="Ⅲ" title="A living timeline" body="Births, weddings, and gatherings, laid out chronologically across every generation you've recorded." />
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 py-10 text-sm text-ink/50">
        Private by design — every family's records are isolated and only visible to invited members.
      </footer>
    </main>
  );
}

function Feature({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="border-t border-brass/40 pt-4">
      <span className="font-display text-2xl text-brass">{n}</span>
      <h3 className="mt-2 font-display text-lg font-medium text-ink">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-ink/60">{body}</p>
    </div>
  );
}

function RingMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10.5" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
