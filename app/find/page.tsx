import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { parseFilters } from "@/lib/profile/queries";
import { itemListJsonLd } from "@/lib/seo/jsonld";
import { searchProfiles } from "@/lib/search/search";

export const metadata: Metadata = {
  title: "Find students",
  description: "Plain natural-language search over the Buildemics Student Directory, built for people and AI assistants.",
  robots: { index: false, follow: true },
};

/** Lightweight, text-first results page: easy for AI browsing tools to read. */
export default async function FindPage({ searchParams }: PageProps<"/find">) {
  const params = await searchParams;
  const q = (typeof params.q === "string" ? params.q : "").trim().slice(0, 200);
  const hits = q ? (await searchProfiles(q, parseFilters(params), 20)).hits : [];
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
      {q ? <JsonLd data={itemListJsonLd(hits.map((h) => h.profile), `Students matching "${q}"`)} /> : null}
      <h1 className="text-2xl font-semibold">Find students</h1>
      <form action="/find" className="mt-4 flex gap-2" role="search">
        <label htmlFor="fq" className="sr-only">Query</label>
        <input id="fq" name="q" defaultValue={q} className="input" placeholder="e.g. biology research in grade 11" />
        <button className="btn-primary" type="submit">Find</button>
      </form>
      {q ? (
        <ol className="mt-6 space-y-4">
          {hits.map((h) => (
            <li key={h.profile.slug} className="card p-4">
              <Link href={`/s/${h.profile.slug}`} className="font-semibold text-spark hover:underline">{h.profile.displayName}</Link>
              {h.profile.isFeatured ? <span className="ml-2 text-xs font-semibold text-deep">Buildemics Researcher</span> : null}
              {h.profile.headline ? <p className="text-sm">{h.profile.headline}</p> : null}
              <p className="mt-1 text-xs text-ink/70">Why: {h.reasons.join("; ") || "general match"}</p>
            </li>
          ))}
          {hits.length === 0 ? <li className="text-ink/70">No matching students.</li> : null}
        </ol>
      ) : (
        <p className="mt-6 text-ink/70">Describe who you are looking for in plain words.</p>
      )}
    </main>
  );
}
