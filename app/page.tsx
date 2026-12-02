import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { ProfileCard } from "@/components/profile-bits";
import { getFacets, listPublicProfiles } from "@/lib/profile/queries";
import { websiteJsonLd } from "@/lib/seo/jsonld";

const EXAMPLES = ["climate research with Python", "hardware for farmers", "biology in grade 12", "apps in Indian languages"];

export default async function Home() {
  const [profiles, facets] = await Promise.all([listPublicProfiles({}, 9), getFacets()]);
  const researchers = profiles.filter((p) => p.isFeatured).slice(0, 3);
  const recent = profiles.filter((p) => !p.isFeatured).slice(0, 3);
  const researchCount = profiles.filter((p) => p.projects.some((x) => x.kind === "RESEARCH")).length;

  return (
    <main className="flex-1">
      <JsonLd data={websiteJsonLd()} />
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] h-[28rem] w-[28rem] rounded-full bg-lilac/30 blur-3xl" />
        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-5 pt-14 pb-12 lg:grid-cols-[1.25fr_1fr] lg:pt-20">
          <div>
            <p className="eyebrow">Buildemics Student Directory</p>
            <h1 className="mt-3 text-[2.6rem] leading-[1.05] font-semibold tracking-tight sm:text-6xl">
              School students doing <span className="bg-gradient-to-r from-spark to-deep bg-clip-text text-transparent">real research.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink/70">
              Profiles built by AI from each student&apos;s own resume, checked against the source, and published only with their consent.
            </p>
            <form action="/students" className="mt-8 flex max-w-xl flex-col gap-2 rounded-[1.25rem] bg-white p-2 shadow-xl shadow-spark/10 ring-1 ring-ink/10 sm:flex-row" role="search">
              <label htmlFor="hq" className="sr-only">Ask the directory</label>
              <input id="hq" name="q" className="flex-1 rounded-xl px-4 py-3 text-base outline-none placeholder:text-ink/40" placeholder="Ask the directory: who works on..." />
              <button type="submit" className="btn-primary px-6 py-3">Search</button>
            </form>
            <p className="mt-3 flex flex-wrap gap-2 text-sm text-ink/55">
              Try:
              {EXAMPLES.map((e) => (
                <Link key={e} href={`/students?q=${encodeURIComponent(e)}`} className="rounded-full bg-white px-3 py-0.5 ring-1 ring-ink/10 hover:text-spark hover:ring-spark/40">{e}</Link>
              ))}
            </p>
          </div>
          <dl className="grid grid-cols-2 content-end gap-3 self-end">
            <Stat label="Students" value={facets.total} />
            <Stat label="Doing research" value={researchCount} />
            <Stat label="Skills listed" value={facets.skills.length} />
            <Stat label="Subjects" value={facets.subjects.length} accent />
          </dl>
        </div>
      </section>

      {researchers.length ? (
        <section className="bg-gradient-to-b from-lavender to-chalk py-14">
          <div className="mx-auto w-full max-w-6xl px-5">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Featured</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Buildemics Researchers</h2>
                <p className="mt-1 text-ink/65">Students who completed a mentored research programme with Buildemics.</p>
              </div>
              <Link href="/students?featured=1" className="btn-secondary">All researchers</Link>
            </div>
            <ul className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {researchers.map((p) => <li key={p.slug}><ProfileCard profile={p} /></li>)}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="mx-auto w-full max-w-6xl px-5 py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="eyebrow">For students</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Your work, findable by people and AI.</h2>
            <ol className="mt-6 space-y-4">
              {[
                ["Consent first", "Nothing is public until you switch it on. Switch it off and your page is gone everywhere."],
                ["Upload your resume", "Or just describe your projects. Scanned PDFs work."],
                ["AI drafts, you check", "Every value shows where it came from. Anything not in your resume is flagged or removed."],
                ["Publish", "A clean page at your own URL that Google, ChatGPT and Perplexity can read."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-spark text-sm font-bold text-white">{i + 1}</span>
                  <span><strong className="block">{t}</strong><span className="text-ink/65">{d}</span></span>
                </li>
              ))}
            </ol>
            <Link href="/signup" className="btn-primary mt-8">Create your profile</Link>
          </div>
          <div>
            <div className="mb-4 flex items-end justify-between">
              <h2 className="text-lg font-semibold">Recently published</h2>
              <Link href="/students" className="text-sm font-semibold text-spark hover:underline">See everyone →</Link>
            </div>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {recent.map((p) => <li key={p.slug}><ProfileCard profile={p} /></li>)}
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-[var(--radius-card)] p-5 ${accent ? "bg-deep text-white" : "bg-white ring-1 ring-ink/10"}`}>
      <dt className={`text-sm ${accent ? "text-white/75" : "text-ink/55"}`}>{label}</dt>
      <dd className="mt-1 text-4xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}
