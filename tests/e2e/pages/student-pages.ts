import { expect, type Page } from "@playwright/test";

/** The signed-in student area: /me dashboard and /me/edit editor. */
export class StudentArea {
  constructor(readonly page: Page) {}

  async demoLogin() {
    await this.page.goto("/login");
    await this.page.getByTestId("demo-login").click();
    await this.page.waitForURL("**/me");
  }

  /** Puts the shared demo account back to a clean state. */
  async resetIfNeeded() {
    await this.page.goto("/me");
    await this.page.waitForLoadState("networkidle");
    const consent = this.page.getByTestId("consent-toggle");
    await this.page.getByRole("button", { name: "Delete all my data" }).click();
    await this.page.getByRole("button", { name: "Yes, delete everything" }).click();
    await this.page.waitForURL("**/me?deleted=1");
    await expect(consent).not.toBeChecked();
  }

  async giveConsent() {
    await this.page.goto("/me");
    await this.page.waitForLoadState("networkidle");
    await this.page.getByTestId("guardian-check").check();
    await this.page.getByTestId("consent-toggle").click();
    await expect(this.page.getByText("Consent saved")).toBeVisible();
    await expect(this.page.getByTestId("consent-toggle")).toBeChecked();
  }

  async revokeConsent() {
    await this.page.goto("/me");
    await this.page.waitForLoadState("networkidle");
    await this.page.getByTestId("consent-toggle").click();
    await expect(this.page.getByText("Consent withdrawn")).toBeVisible();
    await expect(this.page.getByTestId("consent-toggle")).not.toBeChecked();
  }

  async publish() {
    await this.page.goto("/me");
    await this.page.waitForLoadState("networkidle");
    await this.page.getByTestId("publish").click();
    await expect(this.page.getByText("Published! Your profile is live.")).toBeVisible();
  }

  async slug(): Promise<string> {
    await this.page.goto("/me");
    await this.page.waitForLoadState("networkidle");
    const href = await this.page.getByRole("link", { name: /^\/s\// }).getAttribute("href");
    return (href ?? "").replace("/s/", "");
  }
}
