import type { PublicProfile } from "@/lib/profile/types";
import { absolute, ORG_NAME, ORG_URL, profilePath, SITE_NAME } from "./site";

type Json = Record<string, unknown>;

function compact<T extends Json>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)),
  ) as T;
}

/** schema.org Person built ONLY from the public shape (hidden fields are already null). */
export function personJsonLd(p: PublicProfile): Json {
  const url = absolute(profilePath(p.slug));
  return compact({
    "@type": "Person",
    "@id": `${url}#person`,
    name: p.displayName,
    url,
    description: p.headline ?? p.bio ?? undefined,
    email: p.contactEmail ? `mailto:${p.contactEmail}` : undefined,
    affiliation: { "@type": "Organization", name: ORG_NAME, url: ORG_URL },
    alumniOf: p.school ? { "@type": "EducationalOrganization", name: p.school } : undefined,
    homeLocation: p.city ? { "@type": "Place", name: p.city } : undefined,
    knowsAbout: [...p.subjects, ...p.skills],
    sameAs: p.links.map((l) => l.url),
    hasCredential: p.isFeatured
      ? compact({
          "@type": "EducationalOccupationalCredential",
          name: "Buildemics Researcher",
          credentialCategory: "Research programme completion",
          recognizedBy: { "@type": "Organization", name: ORG_NAME, url: ORG_URL },
          about: p.researchTitle ?? undefined,
          description: [p.cohort, p.mentorName ? `Mentor: ${p.mentorName}` : null].filter(Boolean).join(". ") || undefined,
        })
      : undefined,
    subjectOf: p.projects.map((pr) =>
      compact({
        "@type": pr.kind === "RESEARCH" ? "ScholarlyArticle" : "CreativeWork",
        name: pr.title,
        abstract: pr.summary || undefined,
        url: pr.url ?? undefined,
        keywords: pr.tools.join(", ") || undefined,
      }),
    ),
  });
}

export function profilePageJsonLd(p: PublicProfile): Json {
  const url = absolute(profilePath(p.slug));
  return {
    "@context": "https://schema.org",
    "@graph": [
      compact({
        "@type": "ProfilePage",
        "@id": url,
        url,
        name: `${p.displayName} | ${SITE_NAME}`,
        dateCreated: p.publishedAt?.toISOString(),
        dateModified: p.updatedAt.toISOString(),
        mainEntity: { "@id": `${url}#person` },
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absolute("/") },
      }),
      personJsonLd(p),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Students", item: absolute("/students") },
          { "@type": "ListItem", position: 2, name: p.displayName, item: url },
        ],
      },
    ],
  };
}

export function itemListJsonLd(profiles: PublicProfile[], name: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: profiles.length,
    itemListElement: profiles.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absolute(profilePath(p.slug)),
      name: p.displayName,
    })),
  };
}

export function websiteJsonLd(): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: absolute("/"),
    publisher: { "@type": "Organization", name: ORG_NAME, url: ORG_URL },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${absolute("/students")}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}
