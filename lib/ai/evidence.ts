/**
 * Grounding check: does a value (or the quote the model gave as evidence)
 * really appear in the student's own upload? This is what stops the model
 * from inventing skills, schools or projects.
 */

export function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.@]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set(["the", "and", "for", "with", "from", "that", "this", "using", "into", "our", "was", "are"]);

function tokens(text: string): string[] {
  return normalize(text)
    .split(" ")
    .map((t) => t.replace(/^[.]+|[.]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP.has(t));
}

export interface SourceIndex {
  norm: string;
  tokenSet: Set<string>;
}

export function indexSource(source: string): SourceIndex {
  return { norm: ` ${normalize(source)} `, tokenSet: new Set(tokens(source)) };
}

/** Whole-phrase containment on normalized text (word boundaries kept). */
export function containsPhrase(index: SourceIndex, phrase: string): boolean {
  const p = normalize(phrase);
  // Single letters only count for capitalised names like the languages "C" or "R".
  if (p.length === 0 || (p.length === 1 && !/^[A-Z]$/.test(phrase.trim()))) return false;
  return index.norm.includes(` ${p} `) || (p.length >= 6 && index.norm.includes(p));
}

/** Share of the phrase's meaningful tokens found anywhere in the source. */
export function tokenCoverage(index: SourceIndex, phrase: string): number {
  const t = tokens(phrase);
  if (t.length === 0) return 0;
  return t.filter((x) => index.tokenSet.has(x)).length / t.length;
}

export type Grounding = "verified" | "unverified";

const EVIDENCE_COVERAGE = 0.8;

/**
 * Verified when the value itself appears in the source, OR the evidence quote is
 * (almost) verbatim in the source AND the value is mostly made of source words.
 * The second rule allows light rewording ("Class XI" -> 11) but not invention.
 */
export function ground(index: SourceIndex, value: string | null, evidence: string | null): Grounding {
  if (value && containsPhrase(index, value)) return "verified";
  const evidenceFound =
    Boolean(evidence) && (containsPhrase(index, evidence!) || tokenCoverage(index, evidence!) >= EVIDENCE_COVERAGE);
  if (!evidenceFound) return "unverified";
  if (!value) return "verified";
  return tokenCoverage(index, value) >= 0.5 ? "verified" : "unverified";
}
