"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import type { HideableField } from "@/lib/profile/types";
import { saveProfileAction } from "../actions";
import { FlagBadge, FlagNote } from "./flag-badge";
import { ImportPanel } from "./import-panel";
import { markEdited, mergeDraft, type EditorState } from "./merge";
import { ProjectsEditor } from "./projects-editor";
import { TagInput } from "./tag-input";

type Props = { initial: EditorState; isLive: boolean; slug: string };

type ScalarField = "fullName" | "contactEmail" | "school" | "city" | "headline" | "bio";

export function Editor({ initial, isLive, slug }: Props) {
  const router = useRouter();
  const [state, setState] = useState<EditorState>(initial);
  const [removedSkills, setRemovedSkills] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [result, setResult] = useState<{ ok: boolean; message: string; errors?: string[] } | null>(null);
  const [isSaving, startSaving] = useTransition();

  const setField = <K extends keyof EditorState>(key: K, value: EditorState[K]) =>
    setState((s) => ({ ...s, [key]: value, aiFlags: markEdited(s, key as string) }));
  const setScalar = (key: ScalarField, value: string) => setField(key, (value || (key === "fullName" ? "" : null)) as never);
  const isHidden = (f: HideableField) => state.hiddenFields.includes(f);
  const toggleHidden = (f: HideableField) =>
    setState((s) => ({ ...s, hiddenFields: isHidden(f) ? s.hiddenFields.filter((x) => x !== f) : [...s.hiddenFields, f] }));

  function save() {
    startSaving(async () => {
      const r = await saveProfileAction(state);
      setResult(r);
      if (r.ok) router.refresh();
    });
  }

  const visibility = (f: HideableField) => (
    <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ink/60">
      <input type="checkbox" checked={!isHidden(f)} onChange={() => toggleHidden(f)} className="accent-spark" data-testid={`show-${f}`} />
      Show publicly
    </label>
  );

  return (
    <div className="space-y-8">
      <ImportPanel
        onDraft={(d) => {
          setState((s) => mergeDraft(s, d));
          setRemovedSkills(d.removedSkills);
          setWarnings(d.warnings);
          setResult(null);
        }}
      />

      {warnings.length ? (
        <div className="rounded-2xl bg-amber-50 px-5 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <strong>AI notes:</strong> {warnings.join(" ")}
        </div>
      ) : null}

      <Section step="Step 3" title="Review and edit" hint="Badges show where each value came from. Hover a badge to see the quote.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="fullName" label="Full name" flag={state.aiFlags.fullName}>
            <input id="fullName" className="input" value={state.fullName} maxLength={80} onChange={(e) => setScalar("fullName", e.target.value)} />
            <label className="mt-2 flex items-center gap-2 text-xs text-ink/65">
              <input
                type="checkbox"
                className="accent-spark"
                checked={state.nameDisplay === "FIRST_LAST_INITIAL"}
                onChange={(e) => setState((s) => ({ ...s, nameDisplay: e.target.checked ? "FIRST_LAST_INITIAL" : "FULL" }))}
              />
              Show only my first name and last initial publicly
            </label>
          </Field>
          <Field id="school" label="School" flag={state.aiFlags.school} extra={visibility("school")}>
            <input id="school" className="input" value={state.school ?? ""} maxLength={140} onChange={(e) => setScalar("school", e.target.value)} />
          </Field>
          <Field id="grade" label="Grade / class" flag={state.aiFlags.grade} extra={visibility("grade")}>
            <select
              id="grade"
              className="input"
              value={state.grade ?? ""}
              onChange={(e) => setField("grade", e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">Not set</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((g) => (
                <option key={g} value={g}>Grade {g}</option>
              ))}
            </select>
          </Field>
          <Field id="city" label="City" flag={state.aiFlags.city} extra={visibility("city")}>
            <input id="city" className="input" value={state.city ?? ""} maxLength={80} onChange={(e) => setScalar("city", e.target.value)} />
          </Field>
          <Field id="contactEmail" label="Contact email" flag={state.aiFlags.contactEmail} extra={visibility("contactEmail")}>
            <input id="contactEmail" type="email" className="input" value={state.contactEmail ?? ""} onChange={(e) => setScalar("contactEmail", e.target.value)} />
            <p className="mt-1 text-xs text-ink/50">Hidden by default. Students under 18: we suggest keeping it hidden.</p>
          </Field>
          <div className="md:col-span-2">
            <Field id="headline" label="Headline" flag={state.aiFlags.headline}>
              <input id="headline" className="input" value={state.headline ?? ""} maxLength={120} onChange={(e) => setScalar("headline", e.target.value)} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field id="bio" label="About" flag={state.aiFlags.bio}>
              <textarea id="bio" rows={4} className="input" value={state.bio ?? ""} maxLength={800} onChange={(e) => setScalar("bio", e.target.value)} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field id="skills" label="Skills" flag={state.aiFlags.skills}>
              <TagInput id="skills" values={state.skills} max={40} placeholder="Type a skill and press Enter" onChange={(v) => setField("skills", v)} />
              {removedSkills.length ? (
                <p className="mt-1 text-xs text-sky-900">
                  Removed because they are not in your upload: {removedSkills.join(", ")}. Add them back if they are true.
                </p>
              ) : null}
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field id="subjects" label="Subjects and research areas" flag={state.aiFlags.subjects}>
              <TagInput id="subjects" values={state.subjects} max={12} placeholder="e.g. Biology, Economics" onChange={(v) => setField("subjects", v)} />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Research and projects" hint="Research shows first on your profile. Use your own words; numbers and results help.">
        <ProjectsEditor projects={state.projects} onChange={(projects) => setField("projects", projects)} />
      </Section>

      <Section title="Links" hint="GitHub, portfolio, paper. Only http(s) links." extra={visibility("links")}>
        <LinksEditor links={state.links} onChange={(links) => setField("links", links)} />
      </Section>

      <div className="sticky bottom-0 z-10 -mx-5 border-t border-ink/10 bg-white/95 px-5 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" onClick={save} disabled={isSaving} data-testid="save-profile">
            {isSaving ? "Saving..." : isLive ? "Save and update live profile" : "Save draft"}
          </button>
          <Link href="/me" className="btn-ghost">Back to dashboard</Link>
          {isLive ? <Link href={`/s/${slug}`} className="btn-ghost">View public page</Link> : null}
          {result ? (
            <div role="status" className={`text-sm ${result.ok ? "text-emerald-800" : "text-red-700"}`}>
              {result.message}
              {result.errors?.length ? <ul className="list-disc pl-5">{result.errors.slice(0, 4).map((e) => <li key={e}>{e}</li>)}</ul> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Section({ step, title, hint, extra, children }: { step?: string; title: string; hint: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-6">
      <div className="mb-5 flex items-start gap-3">
        <div>
          {step ? <p className="eyebrow">{step}</p> : null}
          <h2 className="mt-1 text-lg font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-ink/60">{hint}</p>
        </div>
        {extra}
      </div>
      {children}
    </section>
  );
}

type Flag = EditorState["aiFlags"][string] | undefined;

function Field({ id, label, flag, extra, children }: { id: string; label: string; flag: Flag; extra?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center">
        <label htmlFor={id} className="text-sm font-medium text-ink/80">{label}</label>
        <FlagBadge flag={flag} />
        {extra}
      </div>
      {children}
      <FlagNote flag={flag} />
    </div>
  );
}

function LinksEditor({ links, onChange }: { links: EditorState["links"]; onChange: (l: EditorState["links"]) => void }) {
  const update = (i: number, patch: Partial<EditorState["links"][number]>) => onChange(links.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div className="space-y-3">
      {links.map((l, i) => (
        <div key={i} className="flex flex-col gap-2 sm:flex-row">
          <input aria-label="Link label" className="input sm:w-40" value={l.label} maxLength={40} placeholder="GitHub" onChange={(e) => update(i, { label: e.target.value })} />
          <input aria-label="Link URL" className="input" type="url" value={l.url} placeholder="https://" onChange={(e) => update(i, { url: e.target.value })} />
          <button type="button" className="btn-ghost text-red-700" onClick={() => onChange(links.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn-secondary" disabled={links.length >= 8} onClick={() => onChange([...links, { label: "", url: "" }])}>
        Add link
      </button>
    </div>
  );
}
