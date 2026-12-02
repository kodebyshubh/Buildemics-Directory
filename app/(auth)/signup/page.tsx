import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { AuthForm } from "../auth-form";
import { AuthShell } from "../auth-shell";

export const metadata: Metadata = { title: "Create your profile", robots: { index: false } };

export default async function SignupPage() {
  if (await getSessionUser()) redirect("/me");
  return (
    <AuthShell title="Create your profile" subtitle="Nothing is public until you give consent and press Publish.">
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
