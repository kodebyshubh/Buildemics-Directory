import { prisma } from "@/lib/db";
import type { Prisma } from "@/lib/generated/prisma/client";
import { toPublicProfile } from "./visibility";
import type { ProfileRow, PublicProfile } from "./types";

/** The single definition of "visible to the public". Every public query starts here. */
export const PUBLIC_WHERE = { status: "PUBLISHED", consentGiven: true } satisfies Prisma.ProfileWhereInput;

export type ProjectKindFilter = "research" | "project";

export interface DirectoryFilters {
  skill?: string;
  subject?: string;
  grade?: number;
  kind?: ProjectKindFilter;
  featured?: boolean;
}

const PROFILE_SELECT = {
  slug: true,
  status: true,
  consentGiven: true,
  fullName: true,
  nameDisplay: true,
  contactEmail: true,
  school: true,
  grade: true,
  city: true,
  headline: true,
  bio: true,
  skills: true,
  subjects: true,
  links: true,
  hiddenFields: true,
  isFeatured: true,
  researchTitle: true,
  mentorName: true,
  cohort: true,
  publishedAt: true,
  updatedAt: true,
  projects: { select: { kind: true, title: true, summary: true, role: true, url: true, tools: true, position: true } },
} satisfies Prisma.ProfileSelect;

/** Parses untrusted URL search params into filters (unknown values are ignored, never errors). */
export function parseFilters(params: Record<string, string | string[] | undefined>): DirectoryFilters {
  const one = (k: string) => {
    const v = params[k];
    const s = (Array.isArray(v) ? v[0] : v)?.trim();
    return s ? s.slice(0, 60) : undefined;
  };
  const grade = Number(one("grade"));
  const kind = one("kind");
  return {
    skill: one("skill"),
    subject: one("subject"),
    grade: Number.isInteger(grade) && grade >= 1 && grade <= 12 ? grade : undefined,
    kind: kind === "research" || kind === "project" ? kind : undefined,
    featured: one("featured") === "1" ? true : undefined,
  };
}

/**
 * Builds the Prisma filter. A filter on a field the student has hidden must not match,
 * otherwise filtering would leak the hidden value (e.g. "grade 9" listing a hidden-grade student).
 */
export function buildWhere(f: DirectoryFilters): Prisma.ProfileWhereInput {
  const and: Prisma.ProfileWhereInput[] = [PUBLIC_WHERE];
  if (f.skill) and.push({ skills: { has: f.skill } });
  if (f.subject) and.push({ subjects: { has: f.subject } });
  if (f.grade) and.push({ grade: f.grade, NOT: { hiddenFields: { has: "grade" } } });
  if (f.kind) and.push({ projects: { some: { kind: f.kind === "research" ? "RESEARCH" : "PROJECT" } } });
  if (f.featured) and.push({ isFeatured: true });
  return { AND: and };
}

/** Researchers first, then newest. */
const ORDER: Prisma.ProfileOrderByWithRelationInput[] = [{ isFeatured: "desc" }, { publishedAt: "desc" }, { slug: "asc" }];

export async function listPublicProfiles(filters: DirectoryFilters = {}, limit = 200): Promise<PublicProfile[]> {
  const rows = await prisma.profile.findMany({ where: buildWhere(filters), select: PROFILE_SELECT, orderBy: ORDER, take: limit });
  return rows.map((r) => toPublicProfile(r as ProfileRow));
}

export async function getPublicProfilesBySlugs(slugs: string[]): Promise<Map<string, PublicProfile>> {
  if (slugs.length === 0) return new Map();
  const rows = await prisma.profile.findMany({ where: { AND: [PUBLIC_WHERE, { slug: { in: slugs } }] }, select: PROFILE_SELECT });
  return new Map(rows.map((r) => [r.slug, toPublicProfile(r as ProfileRow)]));
}

export async function getPublicProfileBySlug(slug: string): Promise<PublicProfile | null> {
  const row = await prisma.profile.findFirst({ where: { AND: [PUBLIC_WHERE, { slug }] }, select: PROFILE_SELECT });
  return row ? toPublicProfile(row as ProfileRow) : null;
}

export type SlugState = "live" | "gone" | "missing";

/** live = public; gone = was public, then withdrawn (410); missing = never public (404). */
export async function getSlugState(slug: string): Promise<SlugState> {
  const row = await prisma.profile.findUnique({
    where: { slug },
    select: { status: true, consentGiven: true, unpublishedAt: true },
  });
  if (!row) return "missing";
  if (row.status === "PUBLISHED" && row.consentGiven) return "live";
  return row.unpublishedAt ? "gone" : "missing";
}

export interface Facet {
  value: string;
  count: number;
}

export interface Facets {
  skills: Facet[];
  subjects: Facet[];
  grades: Facet[];
  total: number;
}

function countValues(lists: string[][]): Facet[] {
  const counts = new Map<string, number>();
  for (const list of lists) for (const v of new Set(list)) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

/** Filter options built from public data only (hidden grades excluded). */
export async function getFacets(): Promise<Facets> {
  const rows = await prisma.profile.findMany({ where: PUBLIC_WHERE, select: { skills: true, subjects: true, grade: true, hiddenFields: true } });
  const grades = rows.filter((r) => r.grade && !r.hiddenFields.includes("grade")).map((r) => [String(r.grade)]);
  return {
    skills: countValues(rows.map((r) => r.skills)),
    subjects: countValues(rows.map((r) => r.subjects)),
    grades: countValues(grades).sort((a, b) => Number(a.value) - Number(b.value)),
    total: rows.length,
  };
}

/** Lightweight list for sitemap / llms.txt. */
export async function listPublicSlugs(): Promise<{ slug: string; updatedAt: Date }[]> {
  return prisma.profile.findMany({ where: PUBLIC_WHERE, select: { slug: true, updatedAt: true }, orderBy: ORDER });
}
