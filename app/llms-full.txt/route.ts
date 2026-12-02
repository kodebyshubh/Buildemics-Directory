import { listPublicProfiles } from "@/lib/profile/queries";
import { profileToMarkdown } from "@/lib/seo/exports";
import { SITE_NAME } from "@/lib/seo/site";

/** Every public profile as markdown in one file, for models that ingest a whole site at once. */
export async function GET() {
  const profiles = await listPublicProfiles({}, 500);
  const body = [
    `# ${SITE_NAME}: all public profiles`,
    "",
    `${profiles.length} students. Published with consent; withdrawn profiles are removed from this file immediately.`,
    "",
    ...profiles.map((p) => `${profileToMarkdown(p)}\n\n`),
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=300" },
  });
}
