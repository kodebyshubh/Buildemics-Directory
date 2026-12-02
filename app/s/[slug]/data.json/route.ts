import { NextResponse } from "next/server";
import { getPublicProfileBySlug, getSlugState } from "@/lib/profile/queries";
import { isValidSlug } from "@/lib/profile/slug";
import { profileToData } from "@/lib/seo/exports";

export async function GET(_req: Request, ctx: RouteContext<"/s/[slug]/data.json">) {
  const { slug } = await ctx.params;
  const p = isValidSlug(slug) ? await getPublicProfileBySlug(slug) : null;
  if (!p) {
    const gone = isValidSlug(slug) && (await getSlugState(slug)) === "gone";
    return NextResponse.json(
      { error: gone ? "This student withdrew consent. Delete any stored copy." : "Not found" },
      { status: gone ? 410 : 404, headers: { "X-Robots-Tag": "noindex" } },
    );
  }
  return NextResponse.json(profileToData(p), {
    headers: { "Cache-Control": "public, max-age=0, s-maxage=60", "Access-Control-Allow-Origin": "*" },
  });
}
