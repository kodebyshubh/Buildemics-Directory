import "dotenv/config";
import { prisma } from "../lib/db";
import { reindexProfile } from "../lib/profile/indexing";
import { SEED_STUDENTS } from "../prisma/seed-data";

/**
 * Idempotent: upserts 10 fictional students (no password, cannot log in) and
 * re-embeds them. Only touches rows with the seed email domain.
 */
const SEED_DOMAIN = "seed.buildemics.invalid";
const DAY = 86_400_000;

async function main(): Promise<void> {
  let embedded = 0;
  for (const s of SEED_STUDENTS) {
    const email = `${s.slug}@${SEED_DOMAIN}`;
    const publishedAt = new Date(Date.now() - s.daysAgo * DAY);
    const user = await prisma.user.upsert({
      where: { email },
      update: { name: s.fullName },
      create: { id: `seed_${s.slug}`, email, name: s.fullName, emailVerified: true },
    });
    const data = {
      slug: s.slug,
      status: "PUBLISHED" as const,
      consentGiven: true,
      guardianConfirmed: true,
      consentAt: publishedAt,
      unpublishedAt: null,
      fullName: s.fullName,
      nameDisplay: s.nameDisplay ?? "FULL",
      contactEmail: email,
      school: s.school,
      grade: s.grade,
      city: s.city,
      headline: s.headline,
      bio: s.bio,
      skills: s.skills,
      subjects: s.subjects,
      links: [],
      hiddenFields: s.hiddenFields ?? ["contactEmail"],
      isFeatured: Boolean(s.featured),
      researchTitle: s.featured?.researchTitle ?? null,
      mentorName: s.featured?.mentorName ?? null,
      cohort: s.featured?.cohort ?? null,
      publishedAt,
    };
    const profile = await prisma.profile.upsert({ where: { userId: user.id }, update: data, create: { ...data, userId: user.id } });
    await prisma.project.deleteMany({ where: { profileId: profile.id } });
    await prisma.project.createMany({
      data: s.projects.map((p, i) => ({ profileId: profile.id, kind: p.kind, title: p.title, summary: p.summary, role: p.role ?? null, tools: p.tools, position: i })),
    });
    const hasConsent = await prisma.consentEvent.count({ where: { profileId: profile.id } });
    if (!hasConsent) {
      await prisma.consentEvent.create({ data: { profileId: profile.id, action: "GRANTED", guardianConfirmed: true, createdAt: publishedAt } });
    }
    const r = await reindexProfile(profile.id);
    if (r.embedded) embedded += 1;
    process.stdout.write(`seeded ${s.slug}${s.featured ? " (researcher)" : ""}${r.embedded ? "" : " [no embedding]"}\n`);
  }
  process.stdout.write(`done: ${SEED_STUDENTS.length} students, ${embedded} embedded\n`);
}

main()
  .catch((e: unknown) => {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
