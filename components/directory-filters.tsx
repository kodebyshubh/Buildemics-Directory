import Link from "next/link";
import type { DirectoryFilters, Facets } from "@/lib/profile/queries";

type Props = { facets: Facets; filters: DirectoryFilters; q: string };

/** Plain GET form: filters live in the URL, so every view is shareable and crawlable. */
export function DirectoryFiltersForm({ facets, filters, q }: Props) {
  const active = Boolean(q || filters.skill || filters.subject || filters.grade || filters.kind || filters.featured);
  return (
    <form action="/students" method="get" className="card p-4 sm:p-5" role="search" aria-label="Search students">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="q" className="sr-only">Search</label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          maxLength={200}
          placeholder='Try "climate research with Python" or "hardware for farmers"'
          className="input flex-1 text-base"
          data-testid="search-input"
        />
        <button type="submit" className="btn-primary px-6">Search</button>
      </div>
      <details className="group mt-3 sm:open:mt-4" open={Boolean(filters.skill || filters.subject || filters.grade || filters.kind)}>
        <summary className="cursor-pointer list-none text-sm font-semibold text-spark select-none">
          <span className="group-open:hidden">Show filters</span>
          <span className="hidden group-open:inline">Hide filters</span>
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select name="skill" label="Skill" value={filters.skill} options={facets.skills.map((f) => [f.value, `${f.value} (${f.count})`])} />
          <Select name="subject" label="Subject" value={filters.subject} options={facets.subjects.map((f) => [f.value, `${f.value} (${f.count})`])} />
          <Select name="grade" label="Grade" value={filters.grade?.toString()} options={facets.grades.map((f) => [f.value, `Grade ${f.value} (${f.count})`])} />
          <Select name="kind" label="Work type" value={filters.kind} options={[["research", "Has research"], ["project", "Has projects"]]} />
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input type="checkbox" name="featured" value="1" defaultChecked={filters.featured} className="accent-spark" />
          Buildemics Researchers only
        </label>
      </details>
      {active ? (
        <Link href="/students" className="mt-3 inline-block text-sm text-ink/70 underline-offset-2 hover:underline">Clear all</Link>
      ) : null}
    </form>
  );
}

function Select({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="label">{label}</label>
      <select id={`f-${name}`} name={name} defaultValue={value ?? ""} className="input">
        <option value="">Any</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </div>
  );
}
