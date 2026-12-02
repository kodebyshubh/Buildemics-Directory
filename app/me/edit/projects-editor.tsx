"use client";

import type { EditorProject } from "./merge";
import { TagInput } from "./tag-input";

type Props = {
  projects: EditorProject[];
  onChange: (next: EditorProject[]) => void;
};

const EMPTY: EditorProject = { kind: "PROJECT", title: "", summary: "", role: null, url: null, tools: [], evidence: null };

export function ProjectsEditor({ projects, onChange }: Props) {
  const update = (i: number, patch: Partial<EditorProject>) =>
    onChange(projects.map((p, j) => (j === i ? { ...p, ...patch, verified: patch.title === undefined ? p.verified : undefined } : p)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= projects.length) return;
    const next = [...projects];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {projects.map((p, i) => (
        <fieldset key={i} className="rounded-2xl border border-ink/10 bg-chalk/50 p-4" data-testid="project-row">
          <legend className="sr-only">Project {i + 1}</legend>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <select
              aria-label="Type"
              value={p.kind}
              onChange={(e) => update(i, { kind: e.target.value as EditorProject["kind"] })}
              className="rounded-full border border-ink/15 bg-white px-3 py-1 text-xs font-semibold"
            >
              <option value="RESEARCH">Research</option>
              <option value="PROJECT">Project</option>
            </select>
            {p.verified === false ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200 ring-inset">
                Not found in your upload, check or remove
              </span>
            ) : null}
            {p.verified ? (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200 ring-inset">
                Found in your upload
              </span>
            ) : null}
            <span className="ml-auto flex gap-1">
              <button type="button" className="btn-ghost px-2 py-1" aria-label="Move up" onClick={() => move(i, -1)}>↑</button>
              <button type="button" className="btn-ghost px-2 py-1" aria-label="Move down" onClick={() => move(i, 1)}>↓</button>
              <button type="button" className="btn-ghost px-2 py-1 text-red-700" onClick={() => onChange(projects.filter((_, j) => j !== i))}>
                Remove
              </button>
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="label" htmlFor={`pt-${i}`}>Title</label>
              <input id={`pt-${i}`} className="input" value={p.title} maxLength={140} onChange={(e) => update(i, { title: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="label" htmlFor={`ps-${i}`}>What you did and what you found</label>
              <textarea id={`ps-${i}`} rows={3} className="input" value={p.summary} maxLength={600} onChange={(e) => update(i, { summary: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor={`pr-${i}`}>Your role</label>
              <input id={`pr-${i}`} className="input" value={p.role ?? ""} maxLength={80} onChange={(e) => update(i, { role: e.target.value || null })} />
            </div>
            <div>
              <label className="label" htmlFor={`pu-${i}`}>Link (optional)</label>
              <input id={`pu-${i}`} className="input" type="url" placeholder="https://" value={p.url ?? ""} onChange={(e) => update(i, { url: e.target.value || null })} />
            </div>
            <div className="md:col-span-2">
              <label className="label" htmlFor={`ptl-${i}`}>Tools and methods</label>
              <TagInput id={`ptl-${i}`} values={p.tools} max={12} placeholder="Python, microscopy..." onChange={(tools) => update(i, { tools })} />
            </div>
          </div>
          {p.evidence ? <p className="mt-2 text-xs text-ink/70">Source: &ldquo;{p.evidence}&rdquo;</p> : null}
        </fieldset>
      ))}
      <button type="button" className="btn-secondary" disabled={projects.length >= 12} onClick={() => onChange([...projects, { ...EMPTY }])}>
        Add a project or research
      </button>
    </div>
  );
}
