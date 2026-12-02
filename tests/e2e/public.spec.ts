import { expect, test } from "@playwright/test";
import { DirectoryPage } from "./pages/directory-page";

test.describe("Public directory", () => {
  test("home shows stats, researchers and a working search", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("real research");
    await expect(page.getByRole("heading", { name: "Buildemics Researchers" })).toBeVisible();
    await page.getByLabel("Ask the directory").fill("telugu speech");
    await page.getByLabel("Ask the directory").press("Enter");
    await expect(page).toHaveURL(/\/students\?q=telugu/);
    await expect(page.getByTestId("profile-card").first()).toContainText("Arjun Reddy");
  });

  test("researchers are listed first with the badge", async ({ page }) => {
    const dir = new DirectoryPage(page);
    await dir.goto();
    expect(await dir.cards.count()).toBeGreaterThanOrEqual(10);
    for (let i = 0; i < 3; i++) await expect(dir.cards.nth(i)).toContainText("Buildemics Researcher");
    await expect(dir.cards.nth(3)).not.toContainText("Buildemics Researcher");
  });

  test("filters live in the URL", async ({ page }) => {
    const dir = new DirectoryPage(page);
    await dir.goto("?grade=10");
    expect(await dir.cardNames()).toContain("Diya Nair");
    for (const card of await dir.cards.all()) await expect(card).not.toContainText("Meher");
    await dir.goto("?skill=Arduino");
    expect(await dir.cardNames()).toContain("Rohan Deshmukh");
    for (const card of await dir.cards.all()) await expect(card).toContainText("Arduino");
    await dir.goto("?kind=research&subject=Mathematics");
    expect(await dir.cardNames()).toEqual(expect.arrayContaining(["Meher Gill", "Ananya Iyer"]));
  });

  test("semantic search explains why each student matched", async ({ page }) => {
    const dir = new DirectoryPage(page);
    await dir.goto();
    await dir.search("someone who builds hardware for farmers");
    await expect(dir.cards.first()).toContainText("Rohan Deshmukh");
    await expect(dir.cards.first().getByLabel("Why this matched")).toBeVisible();
    await dir.search("cooking recipes");
    await expect(page.getByText("No students match yet.")).toBeVisible();
  });

  test("profile page: SSR content, JSON-LD and AI preview", async ({ page }) => {
    await page.goto("/s/kabir-malhotra");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kabir Malhotra");
    await expect(page.getByRole("heading", { name: /Screening Anti-Tubercular Compounds/ })).toBeVisible();
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    const graph = JSON.parse(ld ?? "{}")["@graph"] as { "@type": string }[];
    expect(graph.map((g) => g["@type"])).toEqual(["ProfilePage", "Person", "BreadcrumbList"]);
    await page.getByTestId("ai-preview").locator("summary").click();
    await expect(page.getByTestId("ai-preview").locator("pre")).toContainText("# Kabir Malhotra");
  });

  test("hidden fields never render (initials-only name, hidden city)", async ({ page }) => {
    await page.goto("/s/sara-k");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sara K.");
    const html = await page.content();
    expect(html).not.toContain("Lucknow");
    expect(html).not.toContain("Khan");
    expect(html).not.toContain("seed.buildemics");
  });

  test("unknown profile is a 404", async ({ page }) => {
    const res = await page.goto("/s/no-such-student");
    expect(res?.status()).toBe(404);
  });
});

test.describe("AI and crawler surfaces", () => {
  test("llms.txt, markdown, JSON, ask API, sitemap and robots", async ({ request }) => {
    const llms = await request.get("/llms.txt");
    expect(await llms.text()).toContain("## Buildemics Researchers");
    const md = await request.get("/s/ananya-iyer.md");
    expect(md.headers()["content-type"]).toContain("text/markdown");
    expect(await md.text()).toContain("Forecasting Indian Summer Monsoon Onset");
    const data = await (await request.get("/s/ananya-iyer/data.json")).json();
    expect(data.buildemics_researcher.mentor).toBe("Dr. Meera Raghavan");
    expect(data.contact_email).toBeNull();
    const ask = await (await request.get("/api/ask?q=astronomy")).json();
    expect(ask.itemListElement[0].name).toBe("Ishaan Bose");
    expect(ask.itemListElement[0].match_reasons.length).toBeGreaterThan(0);
    expect(await (await request.get("/sitemap.xml")).text()).toContain("/s/diya-nair");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("GPTBot");
    expect(robots).toContain("Disallow: /me");
  });
});

test("no horizontal overflow on key pages", async ({ page }) => {
  for (const url of ["/", "/students", "/s/ananya-iyer", "/for-ai"]) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, url).toBeLessThanOrEqual(0);
  }
});
