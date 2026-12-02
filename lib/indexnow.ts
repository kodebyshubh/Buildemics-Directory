import "server-only";

/**
 * Tells Bing/Yandex/Seznam (and via them several AI search engines) that URLs changed.
 * Free, optional: runs only when INDEXNOW_KEY and a public site URL are set. Never throws.
 */
export async function pingIndexNow(paths: string[]): Promise<void> {
  const key = process.env.INDEXNOW_KEY?.trim();
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!key || !site || site.includes("localhost") || paths.length === 0) return;
  const host = new URL(site).host;
  try {
    await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${site}/indexnow-key.txt`,
        urlList: paths.map((p) => new URL(p, site).toString()),
      }),
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // Best effort: crawlers still find changes through the sitemap.
  }
}
