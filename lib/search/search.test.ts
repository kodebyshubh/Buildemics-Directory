import { describe, expect, test, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

import { buildWhere, parseFilters } from "@/lib/profile/queries";
import type { PublicProfile } from "@/lib/profile/types";
import { matchReasons, queryTerms } from "./reasons";
import { rankRows } from "./search";

describe("parseFilters", () => {
  test("accepts valid values and ignores junk", () => {
    expect(parseFilters({ skill: "Python", grade: "11", kind: "research", featured: "1" })).toEqual({
      skill: "Python", subject: undefined, grade: 11, kind: "research", featured: true,
    });
    expect(parseFilters({ grade: "99", kind: "drop table" })).toEqual({
      skill: undefined, subject: undefined, grade: undefined, kind: undefined, featured: undefined,
    });
    expect(parseFilters({ skill: ["A", "B"] }).skill).toBe("A");
  });
});

describe("buildWhere", () => {
  test("always requires published + consent", () => {
    const w = buildWhere({}) as { AND: object[] };
    expect(w.AND[0]).toEqual({ status: "PUBLISHED", consentGiven: true });
  });
  test("grade filter never matches students who hid their grade", () => {
    const w = buildWhere({ grade: 9 }) as { AND: object[] };
    expect(w.AND).toContainEqual({ grade: 9, NOT: { hiddenFields: { has: "grade" } } });
  });
});

describe("rankRows", () => {
  test("keeps keyword hits and close semantic hits, drops noise", () => {
    const out = rankRows([
      { slug: "a", sim: 0.69, fts: 0.1, isFeatured: false },
      { slug: "b", sim: 0.66, fts: 0, isFeatured: true },
      { slug: "c", sim: 0.6, fts: 0, isFeatured: false },
      { slug: "d", sim: 0.5, fts: 0.2, isFeatured: false },
    ]);
    expect(out.map((r) => r.slug)).toEqual(["a", "b", "d"]);
    expect(out.find((r) => r.slug === "b")?.semantic).toBe(true);
  });
  test("meaning-only hits must beat the weakest keyword hit", () => {
    const out = rankRows([
      { slug: "k", sim: 0.62, fts: 0.1, isFeatured: false },
      { slug: "s", sim: 0.61, fts: 0, isFeatured: false },
    ]);
    expect(out.map((r) => r.slug)).toEqual(["k"]);
  });
  test("unrelated query returns nothing", () => {
    expect(rankRows([{ slug: "a", sim: 0.54, fts: 0, isFeatured: true }])).toEqual([]);
  });
});

const profile: PublicProfile = {
  slug: "x", displayName: "X", headline: "Building Arduino tools for farmers", bio: null, school: null, grade: null,
  city: null, contactEmail: null, links: [], skills: ["Arduino", "C++"], subjects: ["Physics"], isFeatured: false,
  researchTitle: null, mentorName: null, cohort: null,
  projects: [{ kind: "PROJECT", title: "SMS soil moisture alarm", summary: "Arduino with sensor", role: null, url: null, tools: [] }],
  publishedAt: null, updatedAt: new Date(),
};

describe("matchReasons", () => {
  test("query terms drop stop words and stem", () => {
    expect(queryTerms("students who build sensors")).toEqual(["build", "sensor"]);
  });
  test("explains lexical matches from public fields", () => {
    expect(matchReasons(profile, "arduino physics", false)).toEqual([
      "Skill: Arduino", "Subject: Physics", "Project: SMS soil moisture alarm",
    ]);
  });
  test("semantic-only match is labelled honestly", () => {
    expect(matchReasons(profile, "agriculture", true)).toEqual(["Related by meaning (semantic match), not exact words"]);
  });
});
