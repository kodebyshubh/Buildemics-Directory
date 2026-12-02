import type { Locator, Page } from "@playwright/test";

export class DirectoryPage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly cards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page.getByTestId("search-input");
    this.cards = page.getByTestId("profile-card");
  }

  async goto(query = "") {
    await this.page.goto(`/students${query}`);
  }

  async search(q: string) {
    await this.searchInput.fill(q);
    await Promise.all([this.page.waitForURL(/\/students\?q=/), this.searchInput.press("Enter")]);
  }

  cardNames() {
    return this.cards.locator("h3").allTextContents();
  }
}
