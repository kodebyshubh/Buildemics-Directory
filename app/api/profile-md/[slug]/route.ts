import { getPublicProfileBySlug, getSlugState } from "@/lib/profile/queries";
import { isValidSlug } from "@/lib/profile/slug";
import { profileToMarkdown } from "@/lib/seo/exports";

/** Served publicly at /s/{slug}.md through a rewrite in next.config.ts. */
export async function GET(_req: Request, ctx: RouteContext<"/api/profile-md/[slug]">) {
  const { slug } = await ctx.params;
  const p = isValidSlug(slug) ? await getPublicProfileBySlug(slug) : null;
  if (!p) {
    const gone = isValidSlug(slug) && (await getSlugState(slug)) === "gone";
    return new Response(gone ? "Gone: the student withdrew consent.\n" : "Not found\n", {
      status: gone ? 410 : 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" },
    });
  }
  return new Response(profileToMarkdown(p), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=60" },
  });
}
