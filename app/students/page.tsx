import type { Metadata } from "next";
import Link from "next/link";
import { DirectoryFiltersForm } from "@/components/directory-filters";
import { ProfileCard } from "@/components/profile-bits";
import { JsonLd } from "@/components/json-ld";
import { getFacets, listPublicProfiles, parseFilters } from "@/lib/profile/queries";
import { itemListJsonLd } from "@/lib/seo/jsonld";
import { searchProfiles } from "@/lib/search/search";

export const metadata: Metadata = {
  title: "Students",
  description: "Browse Buildemics school students by skill, subject, grade and research. Buildemics Researchers shown first.",
  alternates: { canonical: "/students" },
};

export default async function StudentsPage({ searchParams }: PageProps<"/students">) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const q = (typeof params.q === "string" ? params.q : "").trim().slice(0, 200);
  const [facets, result] = await Promise.all([
    getFacets(),
    q ? searchProfiles(q, filters) : listPublicProfiles(filters).then((profiles) => ({ hits: profiles.map((profile) => ({ profile, reasons: [] as string[] })), mode: null })),
  ]);
  const hits = result.hits;
  const researchers = hits.filter((h) => h.profile.isFeatured).length;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <JsonLd data={itemListJsonLd(hits.map((h) => h.profile), q ? `Students matching "${q}"` : "Buildemics students")} />
      <p className="eyebrow">Directory</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
        {q ? <>Results for &ldquo;{q}&rdquo;</> : "Meet the students"}
      </h1>
      <p className="mt-2 mb-6 text-ink/70">
        {hits.length} {hits.length === 1 ? "student" : "students"}
        {researchers && !q ? `, ${researchers} Buildemics ${researchers === 1 ? "Researcher" : "Researchers"} first` : ""}.
        {q && result.mode === "hybrid" ? " Ranked by meaning and keywords." : ""}
      </p>
      <DirectoryFiltersForm facets={facets} filters={filters} q={q} />

      <h2 className="sr-only">Students</h2>
      {hits.length ? (
        <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="results">
          {hits.map((h) => (
            <li key={h.profile.slug} className="h-full">
              <ProfileCard profile={h.profile} reasons={h.reasons} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="card mt-8 p-10 text-center">
          <p className="text-lg font-semibold">No students match yet.</p>
          <p className="mt-1 text-ink/70">Try fewer filters or different words.</p>
          <Link href="/students" className="btn-secondary mt-5">See all students</Link>
        </div>
      )}
    </main>
  );
}
