import type { Page } from '@playwright/test';

/** Shared plumbing only. Page objects own locators, actions and their own assertions. */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  protected async goto(path: string): Promise<void> {
    await this.page.goto(path);
  }
}
