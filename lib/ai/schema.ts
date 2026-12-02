import { z } from "zod";

/** JSON schema sent to Groq (strict structured output). Every field required; nulls allowed. */
const sourced = (valueType: "string" | "integer") => ({
  type: "object",
  additionalProperties: false,
  required: ["value", "evidence"],
  properties: {
    value: { type: [valueType, "null"] },
    evidence: { type: ["string", "null"], description: "Short exact quote from the document supporting the value" },
  },
});

export const EXTRACTION_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "fullName", "contactEmail", "school", "grade", "city", "headline", "bio",
    "skills", "subjects", "projects", "links", "warnings",
  ],
  properties: {
    fullName: sourced("string"),
    contactEmail: sourced("string"),
    school: { ...sourced("string"), description: "Current school or institution" },
    grade: { ...sourced("integer"), description: "School grade/class 1-12 only; null for college students" },
    city: sourced("string"),
    headline: { type: ["string", "null"], description: "Max 90 chars, factual, no hype" },
    bio: { type: ["string", "null"], description: "2-3 sentences built only from facts in the document" },
    skills: {
      type: "array",
      items: sourced("string"),
      description: "Concrete skills, tools, languages explicitly in the document",
    },
    subjects: {
      type: "array",
      items: sourced("string"),
      description: "Academic subjects or research fields (e.g. Physics, Climate Science)",
    },
    projects: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "title", "summary", "role", "url", "tools", "evidence"],
        properties: {
          kind: { type: "string", enum: ["RESEARCH", "PROJECT"] },
          title: { type: "string" },
          summary: { type: "string", description: "1-2 sentences, what was built or found" },
          role: { type: ["string", "null"] },
          url: { type: ["string", "null"] },
          tools: { type: "array", items: { type: "string" } },
          evidence: { type: ["string", "null"] },
        },
      },
    },
    links: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "url"],
        properties: { label: { type: "string" }, url: { type: "string" } },
      },
    },
    warnings: { type: "array", items: { type: "string" }, description: "Problems noticed in the document" },
  },
} as const;

const sourcedZ = <T extends z.ZodTypeAny>(v: T) => z.object({ value: v.nullable(), evidence: z.string().nullable() });

/** Runtime validation of the model output (never trust it blindly). */
export const rawExtractionSchema = z.object({
  fullName: sourcedZ(z.string()),
  contactEmail: sourcedZ(z.string()),
  school: sourcedZ(z.string()),
  grade: sourcedZ(z.number().int()),
  city: sourcedZ(z.string()),
  headline: z.string().nullable(),
  bio: z.string().nullable(),
  skills: z.array(sourcedZ(z.string())).max(80),
  subjects: z.array(sourcedZ(z.string())).max(30),
  projects: z
    .array(
      z.object({
        kind: z.enum(["RESEARCH", "PROJECT"]),
        title: z.string(),
        summary: z.string(),
        role: z.string().nullable(),
        url: z.string().nullable(),
        tools: z.array(z.string()).max(30),
        evidence: z.string().nullable(),
      }),
    )
    .max(30),
  links: z.array(z.object({ label: z.string(), url: z.string() })).max(20),
  warnings: z.array(z.string()).max(20),
});

export type RawExtraction = z.infer<typeof rawExtractionSchema>;

export type FlagStatus = "verified" | "unverified" | "generated" | "removed" | "missing";

export interface FieldFlag {
  status: FlagStatus;
  note: string;
  evidence?: string | null;
}

export interface ExtractedProject {
  kind: "RESEARCH" | "PROJECT";
  title: string;
  summary: string;
  role: string | null;
  url: string | null;
  tools: string[];
  evidence: string | null;
  verified: boolean;
}

/** What the review screen receives: clean values + a flag per field. */
export interface ExtractedProfile {
  fullName: string | null;
  contactEmail: string | null;
  school: string | null;
  grade: number | null;
  city: string | null;
  headline: string | null;
  bio: string | null;
  skills: string[];
  subjects: string[];
  projects: ExtractedProject[];
  links: { label: string; url: string }[];
  flags: Record<string, FieldFlag>;
  removedSkills: string[];
  warnings: string[];
}
