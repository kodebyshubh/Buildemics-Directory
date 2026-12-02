import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * One pg Pool per server instance over Neon's POOLED url (PgBouncer).
 * attachDatabasePool lets Vercel Fluid compute close idle clients before a
 * function suspends, so connections do not leak between invocations.
 */
function createClient(): PrismaClient {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not configured");

  // verify-full: encrypt AND verify Neon's certificate (pg treats "require" loosely).
  const url = new URL(raw);
  url.searchParams.set("sslmode", "verify-full");
  url.searchParams.delete("channel_binding");

  const pool = new Pool({ connectionString: url.toString(), max: 5, idleTimeoutMillis: 5_000 });
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Reused across hot reloads in dev so we do not open a new pool per edit. */
export const prisma: PrismaClient = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
