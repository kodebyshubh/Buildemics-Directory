import { z } from "zod";
import { redactHidden } from "./leaks";
import type { NameDisplayMode, ProfileLink, ProfileRow, PublicProfile } from "./types";

/** A profile is public only with consent AND an explicit publish. */
export function isPubliclyVisible(row: Pick<ProfileRow, "status" | "consentGiven">): boolean {
  return row.status === "PUBLISHED" && row.consentGiven;
}

export function formatDisplayName(fullName: string, mode: NameDisplayMode): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (mode === "FULL" || parts.length === 1) return parts.join(" ");
  const last = parts[parts.length - 1];
  return `${parts.slice(0, -1).join(" ")} ${last.charAt(0).toUpperCase()}.`;
}

const linkSchema = z.object({ label: z.string().min(1).max(60), url: z.string().url() });

/** Only http(s) links survive: blocks javascript:, data: and junk from AI output or users. */
export function sanitizeLinks(raw: unknown): ProfileLink[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const parsed = linkSchema.safeParse(item);
    if (!parsed.success) return [];
    const protocol = new URL(parsed.data.url).protocol;
    return protocol === "http:" || protocol === "https:" ? [parsed.data] : [];
  });
}

export function safeHttpUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const protocol = new URL(url).protocol;
    return protocol === "http:" || protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/**
 * Converts a DB row into the public shape, dropping every hidden field.
 * Every public surface goes through here, so privacy is enforced in one place.
 */
export function toPublicProfile(row: ProfileRow): PublicProfile {
  const hidden = new Set(row.hiddenFields);
  const show = <T,>(field: string, value: T): T | null => (hidden.has(field) ? null : value);
  const clean = (text: string | null) => redactHidden(row, text);

  return {
    slug: row.slug,
    displayName: formatDisplayName(row.fullName, row.nameDisplay),
    headline: clean(row.headline),
    bio: clean(row.bio),
    school: show("school", row.school),
    grade: show("grade", row.grade),
    city: show("city", row.city),
    contactEmail: show("contactEmail", row.contactEmail),
    links: hidden.has("links") ? [] : sanitizeLinks(row.links).map((l) => ({ ...l, label: clean(l.label) ?? "" })),
    skills: row.skills.map((s) => clean(s) ?? "").filter(Boolean),
    subjects: row.subjects.map((s) => clean(s) ?? "").filter(Boolean),
    isFeatured: row.isFeatured,
    researchTitle: row.isFeatured ? row.researchTitle : null,
    mentorName: row.isFeatured ? row.mentorName : null,
    cohort: row.isFeatured ? row.cohort : null,
    projects: [...row.projects]
      .sort((a, b) => a.position - b.position)
      .map((p) => ({
        kind: p.kind,
        title: clean(p.title) ?? "",
        summary: clean(p.summary) ?? "",
        role: clean(p.role),
        url: safeHttpUrl(p.url),
        tools: p.tools.map((t) => clean(t) ?? "").filter(Boolean),
      })),
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
  };
}

/** Text used for full-text search and embeddings. Built from the PUBLIC shape only. */
export function buildSearchText(p: PublicProfile): string {
  return [
    p.displayName,
    p.headline,
    p.bio,
    p.school,
    p.grade ? `grade ${p.grade}` : null,
    p.city,
    p.skills.join(", "),
    p.subjects.join(", "),
    p.researchTitle,
    ...p.projects.map((pr) => `${pr.title}. ${pr.summary} ${pr.tools.join(", ")}`),
  ]
    .filter(Boolean)
    .join("\n");
}
