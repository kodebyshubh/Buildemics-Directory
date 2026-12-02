const RESERVED = new Set([
  "admin", "api", "me", "login", "signup", "students", "find", "for-ai",
  "new", "edit", "settings", "llms", "sitemap", "robots",
]);

const MAX_LEN = 48;

/** "Aarav  Sharma!" -> "aarav-sharma". Strips accents and anything outside a-z0-9. */
export function slugify(input: string): string {
  const base = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_LEN)
    .replace(/-+$/g, "");
  return base.length >= 2 ? base : "student";
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= MAX_LEN && !RESERVED.has(slug);
}

/** Picks the first free slug: name, name-2, name-3, ... `isTaken` checks the DB. */
export async function uniqueSlug(
  name: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(name);
  const start = RESERVED.has(base) ? `${base}-student` : base;
  for (let n = 1; n < 1000; n++) {
    const candidate = n === 1 ? start : `${start}-${n}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  throw new Error("Could not find a free slug");
}

/** True when `slug` was generated from `name` (name, name-2, name-student...). */
export function slugFitsName(slug: string, name: string): boolean {
  const base = slugify(name);
  const start = RESERVED.has(base) ? `${base}-student` : base;
  if (slug === start || !slug.startsWith(`${start}-`)) return slug === start;
  return /^[0-9]+$/.test(slug.slice(start.length + 1));
}
