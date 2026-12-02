import { describe, expect, test } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  test("keeps same-site paths", () => {
    expect(safeNext("/me/edit")).toBe("/me/edit");
    expect(safeNext("/students?q=a")).toBe("/students?q=a");
  });
  test("blocks open redirects", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "/\tevil.com", "/\t/evil.com", "https://evil.com", "", null, "/%0a/evil.com"]) {
      const out = safeNext(bad);
      expect(out.startsWith("//")).toBe(false);
      expect(new URL(out, "http://x.test").host).toBe("x.test");
    }
  });
});
