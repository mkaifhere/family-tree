import { acceptInvitationAction } from "@/lib/actions/family";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

export default async function AcceptInvitationPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const user = await getCurrentUser();

  if (!token) {
    return <main className="flex min-h-screen items-center justify-center bg-parchment px-6"><p className="text-danger">Missing invitation token.</p></main>;
  }

  if (!user) {
    redirect(`/login?next=/invitations/accept?token=${token}`);
  }

  async function accept() {
    "use server";
    await acceptInvitationAction(token!);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-parchment px-6">
      <div className="w-full max-w-sm text-center">
        <h1 className="font-display text-2xl font-medium text-ink">You've been invited</h1>
        <p className="mt-2 text-sm text-ink/60">Accept this invitation to join the family archive.</p>
        <form action={accept} className="mt-6">
          <Button type="submit" className="w-full">Accept invitation</Button>
        </form>
      </div>
    </main>
  );
}
