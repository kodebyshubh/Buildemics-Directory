import "dotenv/config";
import { prisma } from "../lib/db";

/** Proves the app's pooled connection: reads catalog info, then a write that is rolled back. */
async function main(): Promise<void> {
  const [{ version }] = await prisma.$queryRaw<{ version: string }[]>`SELECT version()`;
  const ext = await prisma.$queryRaw<{ extname: string; extversion: string }[]>`
    SELECT extname, extversion FROM pg_extension WHERE extname = 'vector'`;
  const tables = await prisma.$queryRaw<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' ORDER BY table_name`;

  process.stdout.write(`Postgres: ${version.split(",")[0]}\n`);
  process.stdout.write(`pgvector: ${ext[0]?.extversion ?? "MISSING"}\n`);
  process.stdout.write(`Tables: ${tables.map((t) => t.table_name).join(", ")}\n`);

  const ROLLBACK = "rollback-on-purpose";
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { id: "dbcheck-user", name: "DB Check", email: "dbcheck@example.invalid" },
      });
      const profile = await tx.profile.create({
        data: { userId: user.id, slug: "dbcheck", fullName: "DB Check", skills: ["sql"] },
      });
      const vec = `[${Array.from({ length: 768 }, () => 0.01).join(",")}]`;
      await tx.$executeRaw`UPDATE profile SET embedding = ${vec}::vector WHERE id = ${profile.id}`;
      const [row] = await tx.$queryRaw<{ dist: number }[]>`
        SELECT embedding <=> ${vec}::vector AS dist FROM profile WHERE id = ${profile.id}`;
      process.stdout.write(`Write + vector round trip OK (cosine distance ${row.dist})\n`);
      throw new Error(ROLLBACK);
    });
  } catch (error: unknown) {
    if (!(error instanceof Error) || error.message !== ROLLBACK) throw error;
  }
  const leftovers = await prisma.user.count({ where: { id: "dbcheck-user" } });
  process.stdout.write(`Rolled back cleanly: ${leftovers === 0}\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`DB check failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
