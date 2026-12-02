import { describe, expect, test } from "vitest";
import { buildSearchText, formatDisplayName, isPubliclyVisible, sanitizeLinks, toPublicProfile } from "./visibility";
import { isValidSlug, slugify, uniqueSlug } from "./slug";
import type { ProfileRow } from "./types";

const row: ProfileRow = {
  slug: "aarav-sharma",
  status: "PUBLISHED",
  consentGiven: true,
  fullName: "Aarav Kumar Sharma",
  nameDisplay: "FULL",
  contactEmail: "aarav@example.com",
  school: "Delhi Public School",
  grade: 11,
  city: "Bengaluru",
  headline: "Climate data researcher",
  bio: "Studies monsoon rainfall.",
  skills: ["Python", "Pandas"],
  subjects: ["Climate Science"],
  links: [
    { label: "GitHub", url: "https://github.com/aarav" },
    { label: "Evil", url: "javascript:alert(1)" },
    { label: "Bad", url: "not a url" },
  ],
  hiddenFields: ["contactEmail"],
  isFeatured: false,
  researchTitle: "Should not leak",
  mentorName: "Dr X",
  cohort: "2026",
  publishedAt: new Date("2026-12-01"),
  updatedAt: new Date("2026-12-02"),
  projects: [
    { kind: "PROJECT", title: "B", summary: "", role: null, url: "javascript:x", tools: [], position: 1 },
    { kind: "RESEARCH", title: "A", summary: "Rainfall", role: "Lead", url: "https://a.org", tools: ["R"], position: 0 },
  ],
};

describe("visibility", () => {
  test("public only when published AND consented", () => {
    expect(isPubliclyVisible({ status: "PUBLISHED", consentGiven: true })).toBe(true);
    expect(isPubliclyVisible({ status: "PUBLISHED", consentGiven: false })).toBe(false);
    expect(isPubliclyVisible({ status: "DRAFT", consentGiven: true })).toBe(false);
  });

  test("hidden fields are removed, not blanked in CSS", () => {
    const pub = toPublicProfile({ ...row, hiddenFields: ["contactEmail", "school", "city", "grade", "links"] });
    expect(pub.contactEmail).toBeNull();
    expect(pub.school).toBeNull();
    expect(pub.city).toBeNull();
    expect(pub.grade).toBeNull();
    expect(pub.links).toEqual([]);
    expect(JSON.stringify(pub)).not.toContain("aarav@example.com");
    expect(JSON.stringify(pub)).not.toContain("Delhi Public School");
  });

  test("email hidden by default row, visible fields kept", () => {
    const pub = toPublicProfile(row);
    expect(pub.contactEmail).toBeNull();
    expect(pub.school).toBe("Delhi Public School");
  });

  test("badge details only for featured students", () => {
    expect(toPublicProfile(row).researchTitle).toBeNull();
    expect(toPublicProfile({ ...row, isFeatured: true }).researchTitle).toBe("Should not leak");
  });

  test("projects sorted by position, unsafe urls dropped", () => {
    const pub = toPublicProfile(row);
    expect(pub.projects.map((p) => p.title)).toEqual(["A", "B"]);
    expect(pub.projects[1].url).toBeNull();
  });

  test("links: only valid http(s)", () => {
    expect(sanitizeLinks(row.links)).toEqual([{ label: "GitHub", url: "https://github.com/aarav" }]);
    expect(sanitizeLinks("nope")).toEqual([]);
  });

  test("display name modes", () => {
    expect(formatDisplayName("Aarav Kumar Sharma", "FIRST_LAST_INITIAL")).toBe("Aarav Kumar S.");
    expect(formatDisplayName("  Priya ", "FIRST_LAST_INITIAL")).toBe("Priya");
    expect(formatDisplayName("Priya Nair", "FULL")).toBe("Priya Nair");
  });

  test("search text never includes hidden values", () => {
    const text = buildSearchText(toPublicProfile({ ...row, hiddenFields: ["school", "contactEmail"] }));
    expect(text).not.toContain("Delhi Public School");
    expect(text).not.toContain("aarav@example.com");
    expect(text).toContain("Python");
    expect(text).toContain("Rainfall");
  });
});

describe("slug", () => {
  test("slugify normalises", () => {
    expect(slugify("Aarav  Sharma!")).toBe("aarav-sharma");
    expect(slugify("Zoë Ñúñez")).toBe("zoe-nunez");
    expect(slugify("!!")).toBe("student");
  });

  test("validates and blocks reserved", () => {
    expect(isValidSlug("aarav-sharma")).toBe(true);
    expect(isValidSlug("admin")).toBe(false);
    expect(isValidSlug("Bad Slug")).toBe(false);
    expect(isValidSlug("https:")).toBe(false);
  });

  test("uniqueSlug adds suffix when taken", async () => {
    const taken = new Set(["priya-nair", "priya-nair-2"]);
    expect(await uniqueSlug("Priya Nair", async (s) => taken.has(s))).toBe("priya-nair-3");
    expect(await uniqueSlug("Admin", async () => false)).toBe("admin-student");
  });
});

describe("slugFitsName", () => {
  test("matches generated variants only", async () => {
    const { slugFitsName } = await import("./slug");
    expect(slugFitsName("sara-khan", "Sara K.")).toBe(false);
    expect(slugFitsName("sara-k", "Sara K.")).toBe(true);
    expect(slugFitsName("sara-k-3", "Sara K.")).toBe(true);
    expect(slugFitsName("sara-kh", "Sara K.")).toBe(false);
  });
});
