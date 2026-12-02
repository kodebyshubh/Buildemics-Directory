import type { ExtractedProfile } from "@/lib/ai/schema";
import type { ProfileInput, ProjectInput } from "@/lib/profile/edit-schema";

export type EditorProject = ProjectInput & { verified?: boolean };
export type EditorState = Omit<ProfileInput, "projects"> & { projects: EditorProject[] };

function unionBy<T>(a: T[], b: T[], key: (t: T) => string): T[] {
  const seen = new Set(a.map((x) => key(x).toLowerCase()));
  return [...a, ...b.filter((x) => !seen.has(key(x).toLowerCase()) && seen.add(key(x).toLowerCase()))];
}

/**
 * Applies an AI draft without throwing away the student's work: scalars take the
 * draft value only when the draft found one; lists are merged; flags are replaced.
 */
export function mergeDraft(current: EditorState, d: ExtractedProfile): EditorState {
  const pick = <T,>(draft: T | null, existing: T): T => (draft === null || draft === "" ? existing : draft);
  return {
    ...current,
    fullName: pick(d.fullName, current.fullName),
    contactEmail: pick(d.contactEmail, current.contactEmail),
    school: pick(d.school, current.school),
    grade: pick(d.grade, current.grade),
    city: pick(d.city, current.city),
    headline: pick(d.headline, current.headline),
    bio: pick(d.bio, current.bio),
    skills: unionBy(current.skills, d.skills, (s) => s).slice(0, 40),
    subjects: unionBy(current.subjects, d.subjects, (s) => s).slice(0, 12),
    links: unionBy(current.links, d.links, (l) => l.url).slice(0, 8),
    projects: unionBy(
      current.projects,
      d.projects.map((p) => ({ ...p, summary: p.summary ?? "" })),
      (p) => p.title,
    ).slice(0, 12),
    aiFlags: Object.fromEntries(
      Object.entries(d.flags).map(([k, f]) => [k, { status: f.status, note: f.note || null, evidence: f.evidence ?? null }]),
    ),
  };
}

/** Marks a field as hand-edited so the AI badge no longer claims it. */
export function markEdited(state: EditorState, field: string): EditorState["aiFlags"] {
  const f = state.aiFlags[field];
  if (!f || f.status === "edited") return state.aiFlags;
  return { ...state.aiFlags, [field]: { status: "edited", note: null, evidence: null } };
}
