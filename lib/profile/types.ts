/** Fields a student can hide. Hidden values never leave the server. */
export const HIDEABLE_FIELDS = ["contactEmail", "school", "city", "grade", "links"] as const;
export type HideableField = (typeof HIDEABLE_FIELDS)[number];

export const DEFAULT_HIDDEN: HideableField[] = ["contactEmail"];

export type NameDisplayMode = "FULL" | "FIRST_LAST_INITIAL";

export interface ProfileLink {
  label: string;
  url: string;
}

export interface PublicProject {
  kind: "RESEARCH" | "PROJECT";
  title: string;
  summary: string;
  role: string | null;
  url: string | null;
  tools: string[];
}

/** The ONLY shape that public pages, JSON-LD, markdown, llms files and search may use. */
export interface PublicProfile {
  slug: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  school: string | null;
  grade: number | null;
  city: string | null;
  contactEmail: string | null;
  links: ProfileLink[];
  skills: string[];
  subjects: string[];
  isFeatured: boolean;
  researchTitle: string | null;
  mentorName: string | null;
  cohort: string | null;
  projects: PublicProject[];
  publishedAt: Date | null;
  updatedAt: Date;
}

/** Minimal DB row shape needed to build a PublicProfile (matches Prisma Profile + projects). */
export interface ProfileRow {
  slug: string;
  status: "DRAFT" | "PUBLISHED";
  consentGiven: boolean;
  fullName: string;
  nameDisplay: NameDisplayMode;
  contactEmail: string | null;
  school: string | null;
  grade: number | null;
  city: string | null;
  headline: string | null;
  bio: string | null;
  skills: string[];
  subjects: string[];
  links: unknown;
  hiddenFields: string[];
  isFeatured: boolean;
  researchTitle: string | null;
  mentorName: string | null;
  cohort: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  projects: {
    kind: "RESEARCH" | "PROJECT";
    title: string;
    summary: string;
    role: string | null;
    url: string | null;
    tools: string[];
    position: number;
  }[];
}
