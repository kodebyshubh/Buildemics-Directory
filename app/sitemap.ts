import type { MetadataRoute } from "next";
import { listPublicSlugs } from "@/lib/profile/queries";
import { absolute, profilePath } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await listPublicSlugs();
  const latest = slugs.reduce((d, s) => (s.updatedAt > d ? s.updatedAt : d), new Date(0));
  return [
    { url: absolute("/"), lastModified: latest, changeFrequency: "daily", priority: 1 },
    { url: absolute("/students"), lastModified: latest, changeFrequency: "daily", priority: 0.9 },
    { url: absolute("/for-ai"), changeFrequency: "monthly", priority: 0.4 },
    ...slugs.map((s) => ({ url: absolute(profilePath(s.slug)), lastModified: s.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
