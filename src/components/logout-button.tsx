"use client";
import { logoutAction } from "@/lib/actions/auth";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button type="submit" className="mt-1 text-xs text-ink/50 hover:text-danger">Log out</button>
    </form>
  );
}
