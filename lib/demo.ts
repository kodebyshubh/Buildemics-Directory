import "server-only";
import { createHmac } from "node:crypto";

/**
 * One shared demo student so reviewers can try the full flow in one click.
 * The password is derived from BETTER_AUTH_SECRET, so it is never stored in code or shown.
 */
export const DEMO_EMAIL = "demo.student@buildemics.demo";
export const DEMO_NAME = "Demo Student";

export function demoPassword(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not configured");
  return createHmac("sha256", secret).update("buildemics-demo-student").digest("base64url").slice(0, 28);
}

export function isDemoEmail(email: string): boolean {
  return email.toLowerCase() === DEMO_EMAIL;
}
