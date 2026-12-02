"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_NAME, demoPassword } from "@/lib/demo";

export interface AuthState {
  error: string | null;
}

const loginSchema = z.object({
  email: z.email("Enter a valid email.").max(200),
  password: z.string().min(1, "Enter your password.").max(200),
});

const signupSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  password: z.string().min(8, "Use at least 8 characters.").max(200),
});

/** Only same-site relative paths are allowed as redirect targets (no open redirect). */
function safeNext(raw: FormDataEntryValue | null): string {
  const next = typeof raw === "string" ? raw : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/me";
}

function authErrorMessage(error: unknown, fallback: string): string {
  const msg = error instanceof Error ? error.message : "";
  if (/invalid email or password/i.test(msg)) return "Wrong email or password.";
  if (/already exists|already registered/i.test(msg)) return "An account with this email already exists. Log in instead.";
  if (/too many/i.test(msg)) return "Too many attempts. Wait a minute and try again.";
  return fallback;
}

export async function loginAction(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    await auth.api.signInEmail({ body: parsed.data, headers: await headers() });
  } catch (error: unknown) {
    return { error: authErrorMessage(error, "Could not log in. Try again.") };
  }
  redirect(safeNext(form.get("next")));
}

export async function signupAction(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse({ name: form.get("name"), email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.email.toLowerCase() === DEMO_EMAIL) return { error: "That email is reserved." };
  try {
    await auth.api.signUpEmail({ body: parsed.data, headers: await headers() });
  } catch (error: unknown) {
    return { error: authErrorMessage(error, "Could not create the account. Try again.") };
  }
  redirect("/me");
}

/** One-click demo: signs into the shared demo student, creating it on first use. */
export async function demoLoginAction(): Promise<void> {
  const body = { email: DEMO_EMAIL, password: demoPassword() };
  const h = await headers();
  try {
    await auth.api.signInEmail({ body, headers: h });
  } catch {
    await auth.api.signUpEmail({ body: { ...body, name: DEMO_NAME }, headers: h });
  }
  redirect("/me");
}

export async function logoutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
