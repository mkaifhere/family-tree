"use server";

import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword, createSession, destroySession } from "@/lib/auth";
import { signupSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from "@/lib/validation";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";

export type ActionResult = { error?: string; fieldErrors?: Record<string, string> } | void;

export async function signupAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { name, email, password } = parsed.data;

  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, email.toLowerCase()) });
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);
  const [user] = await db
    .insert(schema.users)
    .values({ name, email: email.toLowerCase(), passwordHash })
    .returning();

  // Email verification token (no email provider configured — token is logged, not sent)
  const token = nanoid(32);
  await db.insert(schema.verificationTokens).values({
    userId: user.id,
    token,
    type: "email_verify",
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
  });
  console.log(`[EMAIL VERIFICATION] For ${user.email}: /verify-email?token=${token}`);

  await createSession(user.id);
  redirect("/onboarding");
}

export async function loginAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { email, password } = parsed.data;

  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email.toLowerCase()) });
  if (!user) {
    return { error: "Invalid email or password." };
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { error: "Invalid email or password." };
  }

  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function forgotPasswordAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: "Please enter a valid email address." };
  }
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, parsed.data.email.toLowerCase()) });

  // Always return success message regardless of whether the account exists (avoid email enumeration)
  if (user) {
    const token = nanoid(32);
    await db.insert(schema.verificationTokens).values({
      userId: user.id,
      token,
      type: "password_reset",
      expiresAt: new Date(Date.now() + 1000 * 60 * 60).toISOString(),
    });
    console.log(`[PASSWORD RESET] For ${user.email}: /reset-password?token=${token}`);
  }
  return { error: undefined };
}

export async function resetPasswordAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { token, password } = parsed.data;

  const record = await db.query.verificationTokens.findFirst({
    where: eq(schema.verificationTokens.token, token),
  });
  if (!record || record.type !== "password_reset" || new Date(record.expiresAt) < new Date()) {
    return { error: "This reset link is invalid or has expired." };
  }

  const passwordHash = await hashPassword(password);
  await db.update(schema.users).set({ passwordHash }).where(eq(schema.users.id, record.userId));
  await db.delete(schema.verificationTokens).where(eq(schema.verificationTokens.id, record.id));

  redirect("/login");
}
