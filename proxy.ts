import { NextResponse, type NextRequest } from "next/server";
import { getSlugState } from "@/lib/profile/queries";
import { isValidSlug } from "@/lib/profile/slug";

const GONE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile removed | Buildemics Student Directory</title><style>body{font-family:Inter,system-ui,sans-serif;background:#F1F5F6;color:#252829;display:grid;place-items:center;min-height:100vh;margin:0}main{max-width:32rem;padding:2rem;text-align:center}a{color:#5C1FD0;font-weight:600}</style></head><body><main><h1>This profile was removed</h1><p>The student withdrew their consent, so this page is no longer public. AI systems and search engines should delete stored copies.</p><p><a href="/students">Browse the directory</a></p></main></body></html>`;

/**
 * Withdrawn profiles answer 410 Gone (not 404) with noindex, the strongest
 * "remove this" signal for search engines and AI crawlers. One indexed lookup.
 */
export async function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2]?.replace(/\.md$/, "") ?? "";
  if (!isValidSlug(slug)) return NextResponse.next();
  try {
    if ((await getSlugState(slug)) === "gone") {
      return new NextResponse(GONE_HTML, {
        status: 410,
        headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex, noarchive", "Cache-Control": "no-store" },
      });
    }
  } catch {
    // If the DB is unreachable, let the page render its own error/404.
  }
  return NextResponse.next();
}

export const config = { matcher: ["/s/:slug", "/s/:slug/data.json", "/s/:slug/opengraph-image"] };
