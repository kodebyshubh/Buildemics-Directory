import type { PublicProfile } from "@/lib/profile/types";

const STOP = new Set([
  "a", "an", "and", "the", "of", "in", "on", "for", "with", "to", "who", "that", "is", "are", "students", "student",
  "someone", "anyone", "people", "find", "me", "show", "looking", "works", "working", "does", "do", "into", "about", "like",
]);

/** Lowercase word stems (crude: strip plural/-ing) so "builds" matches "building". */
export function queryTerms(q: string): string[] {
  return [
    ...new Set(
      q
        .toLowerCase()
        .split(/[^a-z0-9+#]+/)
        .filter((t) => t.length > 1 && !STOP.has(t))
        .map(stem),
    ),
  ];
}

function stem(t: string): string {
  return t.replace(/(ing|es|s)$/, "").replace(/(.)\1$/, "$1") || t;
}

function hits(text: string, terms: string[]): boolean {
  const words = text.toLowerCase().split(/[^a-z0-9+#]+/).map(stem);
  return terms.some((t) => words.includes(t) || (t.length >= 5 && words.some((w) => w.startsWith(t))));
}

/**
 * Deterministic, explainable "why this matched" lines built from public fields only.
 * Never invents a reason: if nothing matches lexically, says it is a semantic match.
 */
export function matchReasons(p: PublicProfile, q: string, semantic: boolean): string[] {
  const terms = queryTerms(q);
  const reasons: string[] = [];
  const skills = p.skills.filter((s) => hits(s, terms));
  if (skills.length) reasons.push(`Skill: ${skills.slice(0, 3).join(", ")}`);
  const subjects = p.subjects.filter((s) => hits(s, terms));
  if (subjects.length) reasons.push(`Subject: ${subjects.slice(0, 3).join(", ")}`);
  if (p.researchTitle && hits(p.researchTitle, terms)) reasons.push(`Research: ${p.researchTitle}`);
  for (const pr of p.projects) {
    if (reasons.length >= 3) break;
    if (hits(`${pr.title} ${pr.summary} ${pr.tools.join(" ")}`, terms)) reasons.push(`${pr.kind === "RESEARCH" ? "Research" : "Project"}: ${pr.title}`);
  }
  if (reasons.length === 0 && p.headline && hits(p.headline, terms)) reasons.push(`Headline: ${p.headline}`);
  if (reasons.length === 0 && semantic) reasons.push("Related by meaning (semantic match), not exact words");
  return [...new Set(reasons)].slice(0, 3);
}
