import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

/**
 * Atomic fixed-window counter in Postgres: one upsert per call, shared by all
 * serverless instances (in-memory limits would reset per instance).
 * Returns true when the call is allowed.
 */
export async function hit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit_bucket (key, count, "resetAt")
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSec}))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limit_bucket."resetAt" < now() THEN 1 ELSE rate_limit_bucket.count + 1 END,
      "resetAt" = CASE WHEN rate_limit_bucket."resetAt" < now() THEN now() + make_interval(secs => ${windowSec}) ELSE rate_limit_bucket."resetAt" END
    RETURNING count`;
  return (rows[0]?.count ?? 0) <= limit;
}

/** Client IP as seen by Vercel's edge (first x-forwarded-for hop). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
