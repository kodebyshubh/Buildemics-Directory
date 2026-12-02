import { z } from "zod";

const optional = z.string().trim().optional().transform((v) => (v ? v : undefined));

/** Server-side env schema. Values are never logged; only names appear in errors. */
export const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  DIRECT_URL: optional,
  GROQ_API_KEYS: z.string().min(1),
  GROQ_MODEL: optional,
  GROQ_FAST_MODEL: optional,
  GROQ_VISION_MODEL: optional,
  GEMINI_API_KEY: optional,
  BLOB_READ_WRITE_TOKEN: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  NEXT_PUBLIC_SITE_URL: z.string().url(),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  INDEXNOW_KEY: optional,
  ADMIN_EMAILS: optional,
});

export type Env = z.infer<typeof envSchema>;

export interface EnvReport {
  ok: boolean;
  missing: string[];
  present: string[];
}

/** Checks env without exposing values. */
export function checkEnv(source: Record<string, string | undefined>): EnvReport {
  const result = envSchema.safeParse(source);
  const keys = Object.keys(envSchema.shape);
  const missing = result.success
    ? []
    : [...new Set(result.error.issues.map((i) => String(i.path[0])))];
  const present = keys.filter((k) => Boolean(source[k]?.trim()));
  return { ok: result.success, missing, present };
}

/** Splits the comma separated Groq key list, dropping blanks and duplicates. */
export function parseKeyList(raw: string | undefined): string[] {
  if (!raw) return [];
  return [...new Set(raw.split(",").map((k) => k.trim()).filter(Boolean))];
}
