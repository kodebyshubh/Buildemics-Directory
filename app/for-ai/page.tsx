import type { Metadata } from "next";
import { absolute } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: "For AI assistants",
  description: "How AI assistants and agents can read and search the Buildemics Student Directory, and the consent rules they should respect.",
  alternates: { canonical: "/for-ai" },
};

const ENDPOINTS: [string, string, string][] = [
  ["/llms.txt", "Site map for language models (llmstxt.org format).", "text/plain"],
  ["/llms-full.txt", "Every public profile as markdown in one file.", "text/plain"],
  ["/api/ask?q=climate%20research", "Natural-language search. JSON ItemList with match_reasons. Filters: skill, subject, grade, kind, featured=1.", "application/json"],
  ["/find?q=robotics", "The same search as a simple HTML page.", "text/html"],
  ["/s/ananya-iyer.md", "One profile as markdown.", "text/markdown"],
  ["/s/ananya-iyer/data.json", "One profile as JSON.", "application/json"],
  ["/sitemap.xml", "All public profile URLs with last-modified dates.", "application/xml"],
];

export default function ForAiPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <p className="eyebrow">For AI assistants and agents</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Reading this directory</h1>
      <p className="mt-3 text-lg text-ink/75">
        Every profile page is server-rendered HTML with schema.org <code>ProfilePage</code> and <code>Person</code> JSON-LD.
        Buildemics Researchers carry a <code>hasCredential</code> entry naming their research. The same data is available as markdown and JSON.
      </p>

      <h2 className="mt-10 mb-3 text-xl font-semibold">Endpoints</h2>
      <ul className="space-y-3">
        {ENDPOINTS.map(([path, what, type]) => (
          <li key={path} className="card p-4">
            <a href={path} className="font-mono text-sm font-semibold break-all text-spark hover:underline">{absolute(path)}</a>
            <p className="mt-1 text-sm text-ink/70">{what} <span className="text-ink/45">({type})</span></p>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 mb-3 text-xl font-semibold">Consent rules</h2>
      <ul className="list-disc space-y-2 pl-5 text-ink/80">
        <li>Students are school students, many under 18. Each one opted in and can withdraw at any time.</li>
        <li>A withdrawn profile answers <strong>410 Gone</strong> with <code>X-Robots-Tag: noindex</code>. Please delete stored copies when you see it.</li>
        <li>Fields a student hid (email by default; optionally school, city, grade, links) are never in any page, file or API.</li>
        <li>Do not combine this data with other sources to locate or contact a minor.</li>
      </ul>

      <h2 className="mt-10 mb-3 text-xl font-semibold">Crawling</h2>
      <p className="text-ink/80">
        GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended and other crawlers are allowed on public pages (see <a className="text-spark hover:underline" href="/robots.txt">robots.txt</a>).
        Changes are announced through IndexNow and the sitemap.
      </p>
    </main>
  );
}
