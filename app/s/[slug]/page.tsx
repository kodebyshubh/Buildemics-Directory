import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { Avatar, ResearcherBadge } from "@/components/profile-bits";
import { ShareButton } from "@/components/share-button";
import { getPublicProfileBySlug } from "@/lib/profile/queries";
import { isValidSlug } from "@/lib/profile/slug";
import type { PublicProject } from "@/lib/profile/types";
import { profileToMarkdown } from "@/lib/seo/exports";
import { profilePageJsonLd } from "@/lib/seo/jsonld";
import { absolute, profilePath } from "@/lib/seo/site";

async function load(slug: string) {
  return isValidSlug(slug) ? getPublicProfileBySlug(slug) : null;
}

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) return { title: "Profile not found", robots: { index: false } };
  const skills = p.skills.slice(0, 5).join(", ");
  const description = [p.headline, p.isFeatured ? "Buildemics Researcher" : null, skills ? `Skills: ${skills}` : null]
    .filter(Boolean)
    .map((s) => String(s).replace(/[.\s]+$/, ""))
    .join(". ")
    .slice(0, 160);
  return {
    title: p.isFeatured ? `${p.displayName}, Buildemics Researcher` : p.displayName,
    description,
    alternates: { canonical: profilePath(p.slug), types: { "text/markdown": `${profilePath(p.slug)}.md`, "application/json": `${profilePath(p.slug)}/data.json` } },
    openGraph: { type: "profile", title: p.displayName, description, url: profilePath(p.slug) },
    twitter: { card: "summary_large_image", title: p.displayName, description },
  };
}

export default async function ProfilePage({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) notFound();
  const url = absolute(profilePath(p.slug));
  const research = p.projects.filter((x) => x.kind === "RESEARCH");
  const builds = p.projects.filter((x) => x.kind === "PROJECT");
  const meta = [p.grade ? `Grade ${p.grade}` : null, p.school, p.city].filter(Boolean);

  return (
    <main className="flex-1">
      <JsonLd data={profilePageJsonLd(p)} />
      <section className={p.isFeatured ? "relative overflow-hidden bg-gradient-to-br from-deep via-spark to-lilac text-white" : "border-b border-ink/5 bg-white"}>
        {p.isFeatured ? <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/10 blur-3xl" /> : null}
        <div className="relative mx-auto w-full max-w-5xl px-5 py-10 sm:py-14">
          <nav aria-label="Breadcrumb" className={`mb-6 text-sm ${p.isFeatured ? "text-white/75" : "text-ink/70"}`}>
            <Link href="/students" className="hover:underline">Students</Link> <span aria-hidden>/</span> {p.displayName}
          </nav>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar name={p.displayName} size="lg" isFeatured={!p.isFeatured} />
            <div className="min-w-0 flex-1">
              {p.isFeatured ? <div className="mb-2"><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/30">★ Buildemics Researcher</span></div> : null}
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{p.displayName}</h1>
              {p.headline ? <p className={`mt-2 text-lg ${p.isFeatured ? "text-white/90" : "text-ink/75"}`}>{p.headline}</p> : null}
              {meta.length ? <p className={`mt-2 text-sm ${p.isFeatured ? "text-white/75" : "text-ink/70"}`}>{meta.join(" · ")}</p> : null}
            </div>
            <ShareButton url={url} title={`${p.displayName} on Buildemics`} />
          </div>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-8 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-8">
          {p.isFeatured && p.researchTitle ? (
            <section className="card relative overflow-hidden p-6" aria-labelledby="bresearch">
              <div aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-lilac to-deep" />
              <div className="mb-3"><ResearcherBadge /></div>
              <h2 id="bresearch" className="text-xl leading-snug font-semibold">{p.researchTitle}</h2>
              <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm text-ink/70 sm:grid-cols-2">
                {p.mentorName ? <div><dt className="inline font-medium text-ink">Mentor: </dt><dd className="inline">{p.mentorName}</dd></div> : null}
                {p.cohort ? <div><dt className="inline font-medium text-ink">Cohort: </dt><dd className="inline">{p.cohort}</dd></div> : null}
              </dl>
            </section>
          ) : null}
          {p.bio ? (
            <section aria-labelledby="about">
              <h2 id="about" className="eyebrow mb-2">About</h2>
              <p className="text-[17px] leading-relaxed text-ink/85">{p.bio}</p>
            </section>
          ) : null}
          <ProjectList id="research" title="Research" items={research} />
          <ProjectList id="projects" title="Projects" items={builds} />
        </div>

        <aside className="space-y-6">
          {p.skills.length ? <TagBlock title="Skills" items={p.skills} /> : null}
          {p.subjects.length ? <TagBlock title="Subjects" items={p.subjects} /> : null}
          {p.links.length || p.contactEmail ? (
            <section className="card p-5">
              <h2 className="eyebrow mb-3">Links</h2>
              <ul className="space-y-2 text-sm">
                {p.links.map((l) => (
                  <li key={l.url}><a href={l.url} rel="nofollow noopener noreferrer" target="_blank" className="font-medium text-spark hover:underline">{l.label} ↗</a></li>
                ))}
                {p.contactEmail ? <li><a href={`mailto:${p.contactEmail}`} className="font-medium text-spark hover:underline">{p.contactEmail}</a></li> : null}
              </ul>
            </section>
          ) : null}
          <AiPreview markdown={profileToMarkdown(p)} slug={p.slug} />
        </aside>
      </div>
    </main>
  );
}

function ProjectList({ id, title, items }: { id: string; title: string; items: PublicProject[] }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="eyebrow mb-3">{title}</h2>
      <ul className="space-y-4">
        {items.map((pr) => (
          <li key={pr.title} className="card p-5">
            <h3 className="font-semibold">{pr.url ? <a href={pr.url} rel="nofollow noopener noreferrer" target="_blank" className="hover:text-spark">{pr.title} ↗</a> : pr.title}</h3>
            {pr.role ? <p className="text-xs font-medium text-ink/70">{pr.role}</p> : null}
            {pr.summary ? <p className="mt-2 text-ink/75">{pr.summary}</p> : null}
            {pr.tools.length ? <ul className="mt-3 flex flex-wrap gap-1.5">{pr.tools.map((t) => <li key={t} className="chip bg-chalk text-ink/70">{t}</li>)}</ul> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function TagBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="card p-5">
      <h2 className="eyebrow mb-3">{title}</h2>
      <ul className="flex flex-wrap gap-1.5">{items.map((s) => <li key={s} className="chip">{s}</li>)}</ul>
    </section>
  );
}

/** Differentiator: shows the exact machine-readable version AI assistants read. */
function AiPreview({ markdown, slug }: { markdown: string; slug: string }) {
  return (
    <details className="card group p-5" data-testid="ai-preview">
      <summary className="cursor-pointer list-none">
        <span className="eyebrow">How AI sees this profile</span>
        <span className="mt-1 block text-sm text-ink/70 group-open:hidden">Open to preview what ChatGPT, Claude or Perplexity read.</span>
      </summary>
      <pre className="mt-3 max-h-80 overflow-auto rounded-xl bg-ink p-3 text-xs leading-relaxed whitespace-pre-wrap text-chalk">{markdown}</pre>
      <p className="mt-3 flex flex-wrap gap-3 text-xs">
        <a className="font-semibold text-spark hover:underline" href={`/s/${slug}.md`}>Markdown</a>
        <a className="font-semibold text-spark hover:underline" href={`/s/${slug}/data.json`}>JSON</a>
        <Link className="font-semibold text-spark hover:underline" href="/for-ai">About AI access</Link>
      </p>
    </details>
  );
}
