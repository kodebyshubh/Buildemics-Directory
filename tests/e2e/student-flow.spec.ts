import { expect, test } from "@playwright/test";
import { StudentArea } from "./pages/student-pages";

const NOTES = `Demo Student, Class 11 at Greenwood High School, Bengaluru.
Skills: Python, Arduino, data analysis.
Research: Measuring noise pollution near school zones - I placed 6 sound sensors around my school for 3 weeks and found traffic peaks of 78 dB at 8 am.
Project: Bus tracker app - a React web app that shows where the school bus is.`;

// One shared demo account, so the steps run in order and clean up after themselves.
test.describe.configure({ mode: "serial" });

test.describe("Student journey (demo account)", () => {
  test.setTimeout(120_000);

  test("login -> consent -> AI draft -> publish -> revoke (410) -> delete", async ({ page, request }) => {
    const me = new StudentArea(page);
    await me.demoLogin();
    await me.resetIfNeeded();

    // Publishing without consent is blocked.
    await page.getByTestId("publish").click();
    await expect(page.getByText("Turn on consent to appear in the public directory.").last()).toBeVisible();

    // Consent needs the guardian confirmation.
    await page.getByTestId("consent-toggle").click();
    await expect(page.getByRole("status").getByText("parent or guardian knows")).toBeVisible();
    await expect(page.getByTestId("consent-toggle")).not.toBeChecked();
    await me.giveConsent();

    // AI draft from notes (live Groq call), grounded against the notes.
    await page.goto("/me/edit");
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Or describe your projects (optional)").fill(NOTES);
    await page.getByTestId("run-import").click();
    await expect(page.getByText("Draft ready.")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByLabel("School")).toHaveValue(/Greenwood/);
    await expect(page.getByTestId("project-row")).toHaveCount(2);
    await expect(page.locator('[data-flag="verified"]').first()).toBeVisible();

    // Hide the city, then save.
    await page.getByTestId("show-city").uncheck();
    await page.getByTestId("save-profile").click();
    await expect(page.getByText("Draft saved.")).toBeVisible();

    await me.publish();
    const slug = await me.slug();
    expect(slug).toMatch(/^demo-student/);

    const live = await request.get(`/s/${slug}`);
    expect(live.status()).toBe(200);
    const html = await live.text();
    expect(html).toContain("Greenwood");
    expect(html).not.toContain("Bengaluru");
    expect(await (await request.get("/llms.txt")).text()).toContain(`/s/${slug}.md`);

    // Revoke: gone from every surface, URL answers 410 + noindex.
    await me.revokeConsent();
    const gone = await request.get(`/s/${slug}`);
    expect(gone.status()).toBe(410);
    expect(gone.headers()["x-robots-tag"]).toContain("noindex");
    expect((await request.get(`/s/${slug}.md`)).status()).toBe(410);
    expect((await request.get(`/s/${slug}/data.json`)).status()).toBe(410);
    expect(await (await request.get("/llms.txt")).text()).not.toContain(slug);
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain(`/s/${slug}<`);

    await me.resetIfNeeded();
  });

  test("private pages require login", async ({ page }) => {
    await page.goto("/me");
    await expect(page).toHaveURL(/\/login\?next=%2Fme/);
    const res = await page.request.post("/api/me/import", { multipart: { notes: "x".repeat(50) } });
    expect(res.status()).toBe(401);
  });
});
