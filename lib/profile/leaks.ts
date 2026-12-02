import type { NameDisplayMode } from "./types";

/**
 * Hidden fields must not sneak back in through free text (an AI-written bio that says
 * "a Class 11 student in Bengaluru", or the full surname when only initials are shown).
 */
export interface LeakSource {
  fullName: string;
  nameDisplay: NameDisplayMode;
  school: string | null;
  city: string | null;
  grade: number | null;
  contactEmail: string | null;
  hiddenFields: string[];
}

interface Term {
  label: string;
  pattern: RegExp;
  replacement: string;
}

const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wordPattern(value: string): RegExp {
  return new RegExp(`(^|[^\\p{L}\\p{N}])(${escapeRegExp(value.trim())})(?=$|[^\\p{L}\\p{N}])`, "giu");
}

function hiddenTerms(p: LeakSource): Term[] {
  const hidden = new Set(p.hiddenFields);
  const terms: Term[] = [];
  if (hidden.has("city") && p.city && p.city.trim().length >= 2) {
    terms.push({ label: `your city (${p.city})`, pattern: wordPattern(p.city), replacement: "[hidden]" });
  }
  if (hidden.has("school") && p.school && p.school.trim().length >= 3) {
    terms.push({ label: `your school (${p.school})`, pattern: wordPattern(p.school), replacement: "[hidden]" });
  }
  if (hidden.has("contactEmail") && p.contactEmail) {
    terms.push({ label: "your email", pattern: wordPattern(p.contactEmail), replacement: "[hidden]" });
  }
  if (hidden.has("grade") && p.grade) {
    const n = String(p.grade);
    const roman = ROMAN[p.grade] ?? n;
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])((?:grade|class|std\\.?|standard|year)\\s*(?:${n}|${roman})|${n}(?:st|nd|rd|th)\\s*(?:grade|class|standard))(?=$|[^\\p{L}\\p{N}])`,
      "giu",
    );
    terms.push({ label: `your grade (${p.grade})`, pattern, replacement: "a school student" });
  }
  if (p.nameDisplay === "FIRST_LAST_INITIAL") {
    const parts = p.fullName.trim().split(/\s+/);
    const last = parts.length > 1 ? parts[parts.length - 1] : "";
    if (last.length >= 2) {
      terms.push({ label: `your last name (${last})`, pattern: wordPattern(last), replacement: `${last[0].toUpperCase()}.` });
    }
  }
  return terms;
}

/** Labels of hidden values that appear in the given texts (used to block a save). */
export function findHiddenLeaks(p: LeakSource, texts: (string | null | undefined)[]): string[] {
  const joined = texts.filter(Boolean).join("\n");
  return hiddenTerms(p)
    .filter((t) => {
      t.pattern.lastIndex = 0;
      return t.pattern.test(joined);
    })
    .map((t) => t.label);
}

/** Last line of defence on every public surface. */
export function redactHidden(p: LeakSource, text: string | null): string | null {
  if (!text) return text;
  return hiddenTerms(p).reduce((acc, t) => acc.replace(t.pattern, (_m, pre: string) => `${pre}${t.replacement}`), text);
}
