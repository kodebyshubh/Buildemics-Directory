import { z } from "zod";
import { HIDEABLE_FIELDS } from "./types";

const text = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  text(max)
    .nullable()
    .transform((v) => (v ? v : null));

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((u) => {
    try {
      const p = new URL(u);
      return p.protocol === "http:" || p.protocol === "https:";
    } catch {
      return false;
    }
  }, "Links must start with http:// or https://");

const tagList = (maxItems: number) =>
  z
    .array(text(60))
    .max(maxItems)
    .transform((list) => {
      const seen = new Set<string>();
      return list.filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()));
    });

export const projectInputSchema = z.object({
  kind: z.enum(["RESEARCH", "PROJECT"]),
  title: text(140).min(2, "Every project needs a title."),
  summary: text(600),
  role: optionalText(80),
  url: httpUrl.nullable().or(z.literal("").transform(() => null)),
  tools: tagList(12),
  evidence: optionalText(300),
});

export const flagSchema = z.object({
  status: z.enum(["verified", "unverified", "generated", "removed", "missing", "edited"]),
  note: z.string().max(300).nullable().optional(),
  evidence: z.string().max(300).nullable().optional(),
});

/** Everything a student can edit. Validated on the server for every save. */
export const profileInputSchema = z.object({
  fullName: text(80).min(2, "Add your name."),
  nameDisplay: z.enum(["FULL", "FIRST_LAST_INITIAL"]),
  contactEmail: z.email("Contact email looks wrong.").max(200).nullable().or(z.literal("").transform(() => null)),
  school: optionalText(140),
  grade: z.number().int().min(1).max(12).nullable(),
  city: optionalText(80),
  headline: optionalText(120),
  bio: optionalText(800),
  skills: tagList(40),
  subjects: tagList(12),
  links: z.array(z.object({ label: text(40).min(1), url: httpUrl })).max(8),
  hiddenFields: z.array(z.enum(HIDEABLE_FIELDS)).max(HIDEABLE_FIELDS.length),
  projects: z.array(projectInputSchema).max(12),
  aiFlags: z.record(z.string().max(40), flagSchema).default({}),
});

export type ProfileInput = z.infer<typeof profileInputSchema>;
export type ProjectInput = z.infer<typeof projectInputSchema>;

/** Reasons a profile cannot be published yet (empty = ready). */
export function publishBlockers(p: { consentGiven: boolean; fullName: string; headline: string | null; skills: string[]; projects: unknown[] }): string[] {
  const out: string[] = [];
  if (!p.consentGiven) out.push("Turn on consent to appear in the public directory.");
  if (p.fullName.trim().length < 2) out.push("Add your name.");
  if (!p.headline && p.skills.length === 0 && p.projects.length === 0) out.push("Add a headline, a skill or a project.");
  return out;
}
