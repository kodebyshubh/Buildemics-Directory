import { describe, expect, test } from "vitest";
import { containsPhrase, ground, indexSource, tokenCoverage } from "./evidence";
import { verifyExtraction } from "./verify";
import type { RawExtraction } from "./schema";

const SOURCE = `Ananya Iyer
Class XI, Kendriya Vidyalaya, Pune | ananya.iyer@example.com | github.com/ananya
Skills: Python, Arduino, C++
Research: Monsoon rainfall prediction using LSTM networks (mentored by a PhD researcher)
Project: Smart Plant Watering System - built with Arduino and soil sensors.
Links: https://github.com/ananya`;

const s = (value: string | null, evidence: string | null = null) => ({ value, evidence });

function raw(overrides: Partial<RawExtraction> = {}): RawExtraction {
  return {
    fullName: s("Ananya Iyer"),
    contactEmail: s("ananya.iyer@example.com"),
    school: s("Kendriya Vidyalaya"),
    grade: { value: 11, evidence: "Class XI" },
    city: s("Pune"),
    headline: "Student researcher in climate ML",
    bio: "Ananya studies monsoon rainfall.",
    skills: [s("Python"), s("C++"), s("Kubernetes")],
    subjects: [s("Climate Science", "Monsoon rainfall prediction")],
    projects: [
      { kind: "RESEARCH", title: "Monsoon rainfall prediction using LSTM networks", summary: "LSTM model.", role: null, url: null, tools: ["Python"], evidence: "Monsoon rainfall prediction using LSTM networks" },
      { kind: "PROJECT", title: "Mars Rover Navigation AI", summary: "Invented.", role: null, url: "javascript:alert(1)", tools: [], evidence: null },
    ],
    links: [
      { label: "GitHub", url: "https://github.com/ananya" },
      { label: "Fake", url: "https://linkedin.com/in/fake" },
    ],
    warnings: [],
    ...overrides,
  };
}

describe("evidence helpers", () => {
  const idx = indexSource(SOURCE);
  test("phrase containment respects word boundaries", () => {
    expect(containsPhrase(idx, "Python")).toBe(true);
    expect(containsPhrase(idx, "C++")).toBe(true);
    expect(containsPhrase(idx, "Java")).toBe(false);
  });
  test("token coverage", () => {
    expect(tokenCoverage(idx, "monsoon rainfall prediction")).toBe(1);
    expect(tokenCoverage(idx, "quantum gravity")).toBe(0);
  });
  test("ground allows reworded value with real evidence, blocks invention", () => {
    expect(ground(idx, "Pune", null)).toBe("verified");
    expect(ground(idx, "Mumbai", "Pune")).toBe("unverified");
    expect(ground(idx, null, "Monsoon rainfall prediction using LSTM")).toBe("verified");
  });
});

describe("verifyExtraction", () => {
  const out = verifyExtraction(raw(), SOURCE);

  test("keeps grounded scalars and marks them verified", () => {
    expect(out.fullName).toBe("Ananya Iyer");
    expect(out.flags.fullName.status).toBe("verified");
    expect(out.school).toBe("Kendriya Vidyalaya");
    expect(out.grade).toBe(11);
  });

  test("removes skills that are not in the source and reports them", () => {
    expect(out.skills).toEqual(["Python", "C++"]);
    expect(out.removedSkills).toEqual(["Kubernetes"]);
    expect(out.flags.skills.status).toBe("removed");
  });

  test("flags invented projects and strips unsafe urls", () => {
    const fake = out.projects.find((p) => p.title.startsWith("Mars"));
    expect(fake?.verified).toBe(false);
    expect(fake?.url).toBeNull();
    expect(out.projects[0].verified).toBe(true);
    expect(out.flags.projects.status).toBe("unverified");
  });

  test("links must appear literally", () => {
    expect(out.links).toEqual([{ label: "GitHub", url: "https://github.com/ananya" }]);
  });

  test("headline and bio flagged as AI-generated", () => {
    expect(out.flags.headline.status).toBe("generated");
    expect(out.flags.bio.status).toBe("generated");
  });

  test("invented school is kept but flagged unverified", () => {
    const o = verifyExtraction(raw({ school: s("Harvard University") }), SOURCE);
    expect(o.flags.school.status).toBe("unverified");
  });

  test("email not in source is dropped; grade outside 1-12 dropped", () => {
    const o = verifyExtraction(raw({ contactEmail: s("made.up@x.com"), grade: { value: 14, evidence: null } }), SOURCE);
    expect(o.contactEmail).toBeNull();
    expect(o.grade).toBeNull();
    expect(o.flags.grade.status).toBe("missing");
  });

  test("missing values are flagged missing, never invented", () => {
    const o = verifyExtraction(raw({ city: s(null) }), SOURCE);
    expect(o.city).toBeNull();
    expect(o.flags.city.status).toBe("missing");
  });
});
