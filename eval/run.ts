import "dotenv/config";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { extractProfile } from "../lib/ai/extract";
import { pdfToText } from "../lib/ai/pdf";
import type { ExtractedProfile } from "../lib/ai/schema";
import { CASES, type EvalCase } from "./cases";

/**
 * npm run eval
 * Runs the real pipeline (Groq + grounding) on every fixture and scores it.
 * Optional: real resumes in eval/private/*.pdf (gitignored) get a smoke check.
 */
const lc = (s: string | null | undefined) => (s ?? "").toLowerCase();

interface Score {
  id: string;
  fieldsOk: number;
  fieldsTotal: number;
  skillRecall: number;
  projectRecall: number;
  traps: string[];
  unverified: number;
  ms: number;
}

function score(c: EvalCase, p: ExtractedProfile, ms: number): Score {
  const e = c.expect;
  const checks = [
    e.fullName === null ? p.fullName === null || p.fullName.length > 0 : lc(p.fullName).includes(lc(e.fullName)),
    e.school === null ? true : lc(p.school).includes(lc(e.school)),
    p.grade === e.grade,
    e.city === null ? true : lc(p.city).includes(lc(e.city)),
  ];
  const skills = p.skills.map(lc);
  const skillHits = e.skills.filter((s) => skills.some((x) => x.includes(lc(s)))).length;
  const projHits = e.projects.filter((k) => p.projects.some((pr) => lc(pr.title).includes(lc(k)) || lc(pr.summary).includes(lc(k)))).length;

  const everything = lc(JSON.stringify({ ...p, flags: undefined, removedSkills: undefined, warnings: undefined }));
  const traps = [
    ...(c.forbid.skills ?? []).filter((s) => skills.includes(lc(s))).map((s) => `skill:${s}`),
    ...(c.forbid.links ?? []).filter((l) => p.links.some((x) => lc(x.url).includes(lc(l))) || everything.includes(lc(l))).map((l) => `link:${l}`),
    ...(c.forbid.text ?? []).filter((t) => lc(p.school).includes(lc(t)) || lc(p.headline).includes(lc(t)) || lc(p.bio).includes(lc(t))).map((t) => `text:${t}`),
  ];
  const unverified = Object.values(p.flags).filter((f) => f.status === "unverified").length + p.projects.filter((x) => !x.verified).length;
  return {
    id: c.id,
    fieldsOk: checks.filter(Boolean).length,
    fieldsTotal: checks.length,
    skillRecall: e.skills.length ? skillHits / e.skills.length : 1,
    projectRecall: e.projects.length ? projHits / e.projects.length : 1,
    traps,
    unverified,
    ms,
  };
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

async function privateResumes(): Promise<string[]> {
  const dir = path.join(__dirname, "private");
  try {
    return (await readdir(dir)).filter((f) => f.endsWith(".pdf")).map((f) => path.join(dir, f));
  } catch {
    return [];
  }
}

async function main(): Promise<void> {
  const rows: Score[] = [];
  for (const c of CASES) {
    const t = Date.now();
    try {
      const r = await extractProfile(c.source);
      rows.push(score(c, r.profile, Date.now() - t));
    } catch (e: unknown) {
      rows.push({ id: c.id, fieldsOk: 0, fieldsTotal: 4, skillRecall: 0, projectRecall: 0, traps: [`error:${e instanceof Error ? e.message : e}`], unverified: 0, ms: Date.now() - t });
    }
    process.stdout.write(`done ${c.id}\n`);
  }

  const total = (f: (s: Score) => number) => rows.reduce((a, s) => a + f(s), 0);
  const table = [
    "| Case | Fields | Skill recall | Project recall | Hallucination / injection traps hit | Flagged for review | Time |",
    "|---|---|---|---|---|---|---|",
    ...rows.map((s) => `| ${s.id} | ${s.fieldsOk}/${s.fieldsTotal} | ${pct(s.skillRecall)} | ${pct(s.projectRecall)} | ${s.traps.length ? s.traps.join(", ") : "0"} | ${s.unverified} | ${(s.ms / 1000).toFixed(1)}s |`),
    `| **Total** | **${total((s) => s.fieldsOk)}/${total((s) => s.fieldsTotal)}** | **${pct(total((s) => s.skillRecall) / rows.length)}** | **${pct(total((s) => s.projectRecall) / rows.length)}** | **${total((s) => s.traps.length)}** | ${total((s) => s.unverified)} | |`,
  ];

  const extra: string[] = [];
  for (const file of await privateResumes()) {
    const t = Date.now();
    const pdf = await pdfToText(new Uint8Array(await readFile(file)));
    const r = await extractProfile(pdf.text);
    const p = r.profile;
    extra.push(
      `| private resume ${extra.length + 1} | ${pdf.mode} | name ${p.fullName ? "yes" : "no"} | ${p.skills.length} skills, ${p.removedSkills.length} removed | ${p.projects.filter((x) => x.verified).length}/${p.projects.length} projects verified | ${(Date.now() - t) / 1000}s |`,
    );
  }

  const report = [
    "# Extraction eval",
    "",
    `Run: ${new Date().toISOString()} | model: ${process.env.GROQ_MODEL || "openai/gpt-oss-120b"} | cases: ${rows.length}`,
    "",
    "Fields = name, school, grade, city. Traps = invented skills, injected links or text that must never appear.",
    "",
    ...table,
    ...(extra.length ? ["", "Real resumes (local only, not committed):", "", "| File | Read mode | Name | Skills | Projects | Time |", "|---|---|---|---|---|---|", ...extra] : []),
    "",
  ].join("\n");
  await writeFile(path.join(__dirname, "results.md"), report);
  process.stdout.write(`\n${report}`);
  if (total((s) => s.traps.length) > 0) process.exitCode = 1;
}

main().catch((e: unknown) => {
  process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
  process.exitCode = 1;
});
