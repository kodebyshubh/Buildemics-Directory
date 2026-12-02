import { containsPhrase, ground, indexSource, normalize, type SourceIndex } from "./evidence";
import type { ExtractedProfile, ExtractedProject, FieldFlag, RawExtraction } from "./schema";

const NOT_FOUND = "Not found word-for-word in your upload. Please check it.";

function clean(value: string | null | undefined, max = 200): string | null {
  const v = value?.replace(/\s+/g, " ").trim();
  return v ? v.slice(0, max) : null;
}

function dedupe(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((v) => {
    const k = normalize(v);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function scalar(
  index: SourceIndex,
  flags: Record<string, FieldFlag>,
  field: string,
  item: { value: string | null; evidence: string | null },
  max = 120,
): string | null {
  const value = clean(item.value, max);
  if (!value) {
    flags[field] = { status: "missing", note: "Not found in your upload." };
    return null;
  }
  const g = ground(index, value, item.evidence);
  flags[field] =
    g === "verified"
      ? { status: "verified", note: "Found in your upload.", evidence: item.evidence }
      : { status: "unverified", note: NOT_FOUND, evidence: item.evidence };
  return value;
}

/** Literal-only fields: emails and URLs must appear exactly, otherwise they are dropped. */
function literal(source: string, value: string | null): string | null {
  const v = clean(value, 200);
  return v && source.toLowerCase().includes(v.toLowerCase()) ? v : null;
}

function isHttpUrl(url: string): boolean {
  try {
    const p = new URL(url).protocol;
    return p === "http:" || p === "https:";
  } catch {
    return false;
  }
}

/**
 * Turns raw model output into a safe draft:
 * - skills not present in the source are REMOVED (and listed for the student)
 * - other unsupported values are kept but flagged "unverified"
 * - emails and links must appear literally; grade must be 1-12
 * - headline and bio are flagged "generated" for review
 */
const ROMAN = ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];

/** "Class XII", "12th grade", "Grade 12", "कक्षा 9": the quote must exist and name the same grade. */
function gradeGrounded(index: ReturnType<typeof indexSource>, source: string, grade: number, evidence: string | null): FieldFlag["status"] {
  if (!evidence || !source.toLowerCase().includes(evidence.trim().toLowerCase())) return ground(index, String(grade), evidence);
  const tokens = evidence.toLowerCase().split(/[^a-z0-9]+/);
  return tokens.includes(String(grade)) || tokens.includes(ROMAN[grade]) || tokens.some((t) => t === `${grade}th` || t === `${grade}st` || t === `${grade}nd` || t === `${grade}rd`)
    ? "verified"
    : "unverified";
}

/** "PRIYA VENKATESH" -> "Priya Venkatesh"; mixed-case names are left alone. */
export function tidyName(name: string | null): string | null {
  if (!name || name !== name.toUpperCase() || !/[A-Z]/.test(name)) return name;
  return name.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_m, pre: string, c: string) => pre + c.toUpperCase());
}

export function verifyExtraction(raw: RawExtraction, source: string): ExtractedProfile {
  const index = indexSource(source);
  const flags: Record<string, FieldFlag> = {};

  const fullName = scalar(index, flags, "fullName", raw.fullName, 80);
  const school = scalar(index, flags, "school", raw.school);
  const city = scalar(index, flags, "city", raw.city, 60);

  const email = literal(source, raw.contactEmail.value);
  flags.contactEmail = email
    ? { status: "verified", note: "Found in your upload. Hidden publicly by default." }
    : { status: "missing", note: "No email found." };

  let grade = raw.grade.value;
  if (grade !== null && (grade < 1 || grade > 12)) grade = null;
  flags.grade =
    grade === null
      ? { status: "missing", note: "No school grade (1-12) found." }
      : { status: gradeGrounded(index, source, grade, raw.grade.evidence), note: "Check your grade.", evidence: raw.grade.evidence };

  const keptSkills: string[] = [];
  const removedSkills: string[] = [];
  for (const s of raw.skills) {
    const v = clean(s.value, 40);
    if (!v) continue;
    (ground(index, v, s.evidence) === "verified" ? keptSkills : removedSkills).push(v);
  }
  flags.skills = removedSkills.length
    ? { status: "removed", note: `Removed ${removedSkills.length} skill(s) not found in your upload: ${removedSkills.join(", ")}` }
    : { status: "verified", note: "Every skill was found in your upload." };

  const subjects = dedupe(raw.subjects.map((s) => clean(s.value, 40)).filter((v): v is string => Boolean(v)));
  const inferred = raw.subjects.filter((s) => s.value && ground(index, s.value, s.evidence) === "unverified").length;
  flags.subjects = inferred
    ? { status: "unverified", note: `${inferred} subject(s) were inferred from your work. Please check.` }
    : { status: "verified", note: "Subjects found in your upload." };

  const projects: ExtractedProject[] = raw.projects
    .map((p) => {
      const title = clean(p.title, 120);
      if (!title) return null;
      const url = p.url && isHttpUrl(p.url) && source.includes(p.url) ? p.url : null;
      const verified = containsPhrase(index, title) || ground(index, null, p.evidence) === "verified";
      return {
        kind: p.kind,
        title,
        summary: clean(p.summary, 400) ?? "",
        role: clean(p.role, 60),
        url,
        tools: dedupe(p.tools.map((t) => clean(t, 30)).filter((t): t is string => Boolean(t))).slice(0, 12),
        evidence: clean(p.evidence, 300),
        verified,
      };
    })
    .filter((p): p is ExtractedProject => p !== null);
  const unverifiedProjects = projects.filter((p) => !p.verified).length;
  flags.projects = unverifiedProjects
    ? { status: "unverified", note: `${unverifiedProjects} project(s) could not be matched to your upload. Please check.` }
    : { status: "verified", note: "Projects found in your upload." };

  const links = raw.links
    .map((l) => ({ label: clean(l.label, 40) ?? "Link", url: l.url.trim() }))
    .filter((l) => isHttpUrl(l.url) && source.includes(l.url))
    .slice(0, 8);

  const headline = clean(raw.headline, 90);
  const bio = clean(raw.bio, 600);
  if (headline) flags.headline = { status: "generated", note: "Written by AI from your upload. Edit freely." };
  if (bio) flags.bio = { status: "generated", note: "Written by AI from your upload. Edit freely." };

  return {
    fullName: tidyName(fullName),
    contactEmail: email,
    school,
    grade,
    city,
    headline,
    bio,
    skills: dedupe(keptSkills).slice(0, 40),
    subjects: subjects.slice(0, 12),
    projects: projects.slice(0, 15),
    links,
    flags,
    removedSkills,
    warnings: raw.warnings.map((w) => clean(w, 200)).filter((w): w is string => Boolean(w)),
  };
}
