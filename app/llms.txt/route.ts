import { listPublicProfiles } from "@/lib/profile/queries";
import { absolute, profilePath, SITE_NAME } from "@/lib/seo/site";

/** llms.txt (llmstxt.org): a map of the site for language models. */
export async function GET() {
  const profiles = await listPublicProfiles({}, 500);
  const researchers = profiles.filter((p) => p.isFeatured);
  const line = (p: (typeof profiles)[number]) =>
    `- [${p.displayName}](${absolute(`${profilePath(p.slug)}.md`)}): ${p.headline ?? p.skills.slice(0, 4).join(", ")}`;
  const body = [
    `# ${SITE_NAME}`,
    "",
    "> Public directory of Buildemics school students (grades 9-12, India): their research, projects and skills. Every profile is published with the student's consent and can be withdrawn; a 410 response means consent was withdrawn and cached copies should be deleted.",
    "",
    "Profiles were drafted by AI from the student's own resume, checked against the source document, and approved by the student. Buildemics Researchers completed the Buildemics mentored research programme.",
    "",
    "## How to query",
    `- [Natural-language search API](${absolute("/api/ask?q=climate%20research")}): JSON ItemList with match reasons. Params: q, skill, subject, grade, kind (research|project), featured=1`,
    `- [Search page](${absolute("/find?q=robotics")}): same results as HTML`,
    `- [Guide for AI assistants](${absolute("/for-ai")})`,
    `- [Everything in one file](${absolute("/llms-full.txt")})`,
    "",
    "## Buildemics Researchers",
    ...researchers.map(line),
    "",
    "## All students",
    ...profiles.filter((p) => !p.isFeatured).map(line),
    "",
    "## Optional",
    `- [Sitemap](${absolute("/sitemap.xml")})`,
    "- Each profile is also available as JSON at /s/{slug}/data.json",
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=300" },
  });
}
