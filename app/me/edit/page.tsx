import type { Metadata } from "next";
import { getOrCreateMyProfile } from "@/lib/profile/owner";
import { sanitizeLinks } from "@/lib/profile/visibility";
import { HIDEABLE_FIELDS, type HideableField } from "@/lib/profile/types";
import { flagSchema } from "@/lib/profile/edit-schema";
import { requireUser } from "@/lib/session";
import { Editor } from "./editor";
import type { EditorState } from "./merge";

export const metadata: Metadata = { title: "Edit your profile", robots: { index: false } };

function readFlags(raw: unknown): EditorState["aiFlags"] {
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(
    Object.entries(raw as Record<string, unknown>).flatMap(([k, v]) => {
      const f = flagSchema.safeParse(v);
      return f.success ? [[k, f.data]] : [];
    }),
  );
}

export default async function EditPage() {
  const user = await requireUser("/me/edit");
  const p = await getOrCreateMyProfile(user);
  const initial: EditorState = {
    fullName: p.fullName,
    nameDisplay: p.nameDisplay,
    contactEmail: p.contactEmail,
    school: p.school,
    grade: p.grade,
    city: p.city,
    headline: p.headline,
    bio: p.bio,
    skills: p.skills,
    subjects: p.subjects,
    links: sanitizeLinks(p.links),
    hiddenFields: p.hiddenFields.filter((f): f is HideableField => (HIDEABLE_FIELDS as readonly string[]).includes(f)),
    projects: p.projects.map((pr) => ({ kind: pr.kind, title: pr.title, summary: pr.summary, role: pr.role, url: pr.url, tools: pr.tools, evidence: pr.evidence })),
    aiFlags: readFlags(p.aiFlags),
  };
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Your profile</h1>
      <p className="mt-1 mb-8 text-ink/65">Upload, let AI draft, then check every field. You stay in control of what is public.</p>
      <Editor initial={initial} isLive={p.status === "PUBLISHED" && p.consentGiven} slug={p.slug} />
    </main>
  );
}
