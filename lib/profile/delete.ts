import "server-only";
import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { DEMO_EMAIL } from "@/lib/demo";
import { pingIndexNow } from "@/lib/indexnow";

const DEMO_IDLE_MS = 30 * 60_000;

/** Deletes a profile with its projects, uploads (and stored resume files) and consent log. */
export async function deleteProfileCompletely(profileId: string): Promise<void> {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { slug: true, status: true, uploads: { where: { blobUrl: { not: null } }, select: { blobUrl: true } } },
  });
  if (!profile) return;
  const urls = profile.uploads.map((u) => u.blobUrl).filter((u): u is string => Boolean(u));
  if (urls.length) {
    try {
      await del(urls);
    } catch {
      // Blob cleanup is best effort; the DB rows (and every public surface) are removed regardless.
    }
  }
  await prisma.profile.delete({ where: { id: profileId } });
  for (const path of ["/", "/students", "/me", `/s/${profile.slug}`]) revalidatePath(path);
  if (profile.status === "PUBLISHED") await pingIndexNow([`/s/${profile.slug}`]);
}

/** The demo account is shared: wipe its profile when nobody has touched it for 30 minutes. */
export async function resetStaleDemoProfile(): Promise<void> {
  const profile = await prisma.profile.findFirst({
    where: { user: { email: DEMO_EMAIL }, updatedAt: { lt: new Date(Date.now() - DEMO_IDLE_MS) } },
    select: { id: true },
  });
  if (profile) await deleteProfileCompletely(profile.id);
}
