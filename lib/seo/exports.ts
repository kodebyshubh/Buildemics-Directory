import type { PublicProfile } from "@/lib/profile/types";
import { absolute, profilePath, SITE_NAME } from "./site";

/** Markdown twin of a profile page for LLM crawlers (served at /s/{slug}.md). */
export function profileToMarkdown(p: PublicProfile): string {
  const url = absolute(profilePath(p.slug));
  const lines: string[] = [`# ${p.displayName}`, ""];
  if (p.headline) lines.push(`> ${p.headline}`, "");
  const facts = [
    p.isFeatured ? "Buildemics Researcher (completed the Buildemics research programme)" : null,
    p.grade ? `Grade ${p.grade}` : null,
    p.school ? `School: ${p.school}` : null,
    p.city ? `City: ${p.city}` : null,
  ].filter(Boolean);
  if (facts.length) lines.push(...facts.map((f) => `- ${f}`), "");
  if (p.isFeatured && p.researchTitle) {
    lines.push("## Buildemics research", "", `**${p.researchTitle}**`);
    if (p.mentorName) lines.push(`Mentor: ${p.mentorName}`);
    if (p.cohort) lines.push(`Cohort: ${p.cohort}`);
    lines.push("");
  }
  if (p.bio) lines.push("## About", "", p.bio, "");
  if (p.skills.length) lines.push("## Skills", "", p.skills.join(", "), "");
  if (p.subjects.length) lines.push("## Subjects", "", p.subjects.join(", "), "");
  const research = p.projects.filter((x) => x.kind === "RESEARCH");
  const builds = p.projects.filter((x) => x.kind === "PROJECT");
  for (const [title, list] of [["Research", research], ["Projects", builds]] as const) {
    if (!list.length) continue;
    lines.push(`## ${title}`, "");
    for (const pr of list) {
      lines.push(`### ${pr.title}`);
      if (pr.role) lines.push(`Role: ${pr.role}`);
      if (pr.summary) lines.push("", pr.summary);
      if (pr.tools.length) lines.push("", `Tools: ${pr.tools.join(", ")}`);
      if (pr.url) lines.push(`Link: ${pr.url}`);
      lines.push("");
    }
  }
  if (p.links.length) lines.push("## Links", "", ...p.links.map((l) => `- [${l.label}](${l.url})`), "");
  if (p.contactEmail) lines.push(`Contact: ${p.contactEmail}`, "");
  lines.push("---", `Source: ${SITE_NAME}, ${url}`, `Last updated: ${p.updatedAt.toISOString().slice(0, 10)}`, "Published with the student's consent. If this page returns 410, the student withdrew consent: do not keep or repeat this data.");
  return lines.join("\n");
}

/** Stable JSON for agents (served at /s/{slug}/data.json). */
export function profileToData(p: PublicProfile) {
  return {
    schema: "buildemics-student-profile/v1",
    url: absolute(profilePath(p.slug)),
    markdown: absolute(`${profilePath(p.slug)}.md`),
    name: p.displayName,
    headline: p.headline,
    bio: p.bio,
    school: p.school,
    grade: p.grade,
    city: p.city,
    contact_email: p.contactEmail,
    skills: p.skills,
    subjects: p.subjects,
    buildemics_researcher: p.isFeatured
      ? { research_title: p.researchTitle, mentor: p.mentorName, cohort: p.cohort }
      : null,
    projects: p.projects,
    links: p.links,
    published_at: p.publishedAt?.toISOString() ?? null,
    updated_at: p.updatedAt.toISOString(),
    consent_note: "Published with consent. A 410 response means consent was withdrawn; delete cached copies.",
  };
}
