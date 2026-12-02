import "dotenv/config";
import { parseArgs } from "node:util";
import { prisma } from "../lib/db";
import { reindexProfile } from "../lib/profile/indexing";

/**
 * Admin tool for the "Buildemics Researcher" badge (an admin web UI is planned).
 *   npm run admin:feature -- <slug> --title "Research title" --mentor "Dr. X" --cohort "Summer 2026"
 *   npm run admin:feature -- <slug> --off
 */
async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { title: { type: "string" }, mentor: { type: "string" }, cohort: { type: "string" }, off: { type: "boolean" } },
  });
  const slug = positionals[0];
  if (!slug) throw new Error('usage: npm run admin:feature -- <slug> --title "..." --mentor "..." --cohort "..." | --off');
  const profile = await prisma.profile.findUnique({ where: { slug }, select: { id: true } });
  if (!profile) throw new Error(`No profile with slug "${slug}"`);
  if (!values.off && !values.title) throw new Error("--title is required when featuring a student");

  await prisma.profile.update({
    where: { id: profile.id },
    data: values.off
      ? { isFeatured: false, researchTitle: null, mentorName: null, cohort: null }
      : { isFeatured: true, researchTitle: values.title?.slice(0, 200), mentorName: values.mentor?.slice(0, 80) ?? null, cohort: values.cohort?.slice(0, 80) ?? null },
  });
  await reindexProfile(profile.id);
  process.stdout.write(`${slug}: ${values.off ? "badge removed" : "marked as Buildemics Researcher"}\n`);
}

main()
  .catch((e: unknown) => {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
