export const SITE_NAME = "Buildemics Student Directory";
export const ORG_NAME = "Buildemics";
export const ORG_URL = "https://buildemics.com";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
}

export function absolute(path: string): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function profilePath(slug: string): string {
  return `/s/${slug}`;
}
