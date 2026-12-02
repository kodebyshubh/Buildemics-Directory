import { prisma } from "@/lib/db";
import { embed, toPgVector } from "@/lib/ai/gemini";
import { buildSearchText, toPublicProfile } from "./visibility";
import type { ProfileRow } from "./types";

/**
 * Rebuilds searchText + embedding from the PUBLIC shape, so hidden fields never
 * reach full-text search or the vector index. Call after any publish/edit.
 * Embedding failure is non-fatal: keyword search still works.
 */
export async function reindexProfile(profileId: string): Promise<{ embedded: boolean }> {
  const row = await prisma.profile.findUnique({ where: { id: profileId }, include: { projects: true } });
  if (!row) throw new Error("Profile not found");
  const searchText = buildSearchText(toPublicProfile(row as unknown as ProfileRow));
  await prisma.profile.update({ where: { id: profileId }, data: { searchText } });

  const vector = await embed(searchText, "RETRIEVAL_DOCUMENT");
  if (vector) {
    await prisma.$executeRaw`UPDATE profile SET embedding = ${toPgVector(vector)}::vector WHERE id = ${profileId}`;
  } else {
    await prisma.$executeRaw`UPDATE profile SET embedding = NULL WHERE id = ${profileId}`;
  }
  return { embedded: vector !== null };
}
