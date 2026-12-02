import { describe, expect, test } from "vitest";
import { checkEnv, parseKeyList } from "./env";

const valid = {
  DATABASE_URL: "postgresql://u:p@host/db",
  GROQ_API_KEYS: "a,b",
  BLOB_READ_WRITE_TOKEN: "tok",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
};

describe("checkEnv", () => {
  test("passes when all required vars are present", () => {
    expect(checkEnv(valid).ok).toBe(true);
  });

  test("reports missing names without values", () => {
    const report = checkEnv({ ...valid, DATABASE_URL: "", BLOB_READ_WRITE_TOKEN: undefined });
    expect(report.ok).toBe(false);
    expect(report.missing).toEqual(expect.arrayContaining(["DATABASE_URL", "BLOB_READ_WRITE_TOKEN"]));
  });

  test("rejects a short auth secret", () => {
    expect(checkEnv({ ...valid, BETTER_AUTH_SECRET: "short" }).missing).toContain("BETTER_AUTH_SECRET");
  });
});

describe("parseKeyList", () => {
  test("splits, trims, drops blanks and duplicates", () => {
    expect(parseKeyList(" a, b,,a ,c ")).toEqual(["a", "b", "c"]);
  });

  test("returns empty list for undefined", () => {
    expect(parseKeyList(undefined)).toEqual([]);
  });
});
