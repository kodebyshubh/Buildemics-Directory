import { NextResponse } from "next/server";
import { listPublicProfiles, parseFilters } from "@/lib/profile/queries";
import { searchProfiles } from "@/lib/search/search";
import { absolute, profilePath } from "@/lib/seo/site";

/**
 * GET /api/ask?q=... (+ optional skill, subject, grade, kind, featured)
 * Natural-language search for AI agents. Returns schema.org ItemList JSON with match reasons.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const params = Object.fromEntries(url.searchParams);
  const q = (params.q ?? "").trim().slice(0, 200);
  const filters = parseFilters(params);
  const hits = q
    ? (await searchProfiles(q, filters, 20)).hits
    : (await listPublicProfiles(filters, 20)).map((profile) => ({ profile, reasons: [] as string[] }));
  return NextResponse.json(
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      query: q || null,
      filters,
      numberOfItems: hits.length,
      itemListElement: hits.map((h, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: h.profile.displayName,
        url: absolute(profilePath(h.profile.slug)),
        data: absolute(`${profilePath(h.profile.slug)}/data.json`),
        headline: h.profile.headline,
        buildemics_researcher: h.profile.isFeatured,
        skills: h.profile.skills,
        match_reasons: h.reasons,
      })),
    },
    { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=0, s-maxage=30" } },
  );
}
