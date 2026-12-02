import { describe, expect, test } from "vitest";
import { findHiddenLeaks, redactHidden, type LeakSource } from "./leaks";

const base: LeakSource = {
  fullName: "Sara Khan",
  nameDisplay: "FIRST_LAST_INITIAL",
  school: "Greenwood High School",
  city: "Bengaluru",
  grade: 11,
  contactEmail: "sara@example.com",
  hiddenFields: ["contactEmail", "city", "grade"],
};

describe("hidden values in free text", () => {
  test("finds city, grade (digits and roman), surname and email", () => {
    const leaks = findHiddenLeaks(base, ["Sara Khan is a Class XI student in Bengaluru.", "Mail sara@example.com"]);
    expect(leaks).toEqual(["your city (Bengaluru)", "your email", "your grade (11)", "your last name (Khan)"]);
  });

  test("visible fields are not flagged", () => {
    expect(findHiddenLeaks(base, ["Studies at Greenwood High School"])).toEqual([]);
  });

  test("no partial-word matches", () => {
    expect(findHiddenLeaks(base, ["Khanna Lab", "grade 110"])).toEqual([]);
  });

  test("redaction keeps sentences readable", () => {
    expect(redactHidden(base, "Sara Khan is in 11th grade in Bengaluru.")).toBe("Sara K. is in a school student in [hidden].");
    expect(redactHidden({ ...base, hiddenFields: [], nameDisplay: "FULL" }, "Bengaluru")).toBe("Bengaluru");
  });
});
