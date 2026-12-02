import "server-only";
import { prisma } from "@/lib/db";
import type { SessionUser } from "@/lib/session";
import { uniqueSlug } from "./slug";

const OWNER_INCLUDE = {
  projects: { orderBy: { position: "asc" } },
  consentEvents: { orderBy: { createdAt: "desc" }, take: 10 },
  uploads: { orderBy: { createdAt: "desc" }, take: 5, select: { id: true, kind: true, fileName: true, mode: true, createdAt: true } },
} as const;

/** The signed-in student's own profile, created on first visit (DRAFT, no consent). */
export async function getOrCreateMyProfile(user: SessionUser) {
  const existing = await prisma.profile.findUnique({ where: { userId: user.id }, include: OWNER_INCLUDE });
  if (existing) return existing;
  const slug = await uniqueSlug(user.name, async (s) => (await prisma.profile.count({ where: { slug: s } })) > 0);
  // Privacy-first defaults for minors: email and city start hidden; students can show them.
  return prisma.profile.create({
    data: { userId: user.id, slug, fullName: user.name, hiddenFields: ["contactEmail", "city"] },
    include: OWNER_INCLUDE,
  });
}

export type MyProfile = Awaited<ReturnType<typeof getOrCreateMyProfile>>;
