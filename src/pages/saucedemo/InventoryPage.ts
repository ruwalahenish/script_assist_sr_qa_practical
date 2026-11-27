import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../base/BasePage';

export const SORT = {
  nameAsc: 'Name (A to Z)',
  nameDesc: 'Name (Z to A)',
  priceAsc: 'Price (low to high)',
  priceDesc: 'Price (high to low)',
} as const;
export type SortOption = (typeof SORT)[keyof typeof SORT];

export class InventoryPage extends BasePage {
  private readonly list: Locator = this.page.getByTestId('inventory-list');
  private readonly items: Locator = this.page.getByTestId('inventory-item');
  private readonly names: Locator = this.page.getByTestId('inventory-item-name');
  private readonly prices: Locator = this.page.getByTestId('inventory-item-price');
  private readonly images: Locator = this.page.getByTestId('inventory-list').getByRole('img');
  private readonly sortSelect: Locator = this.page.getByTestId('product-sort-container');
  private readonly cartBadge: Locator = this.page.getByTestId('shopping-cart-badge');
  private readonly cartLink: Locator = this.page.getByTestId('shopping-cart-link');

  async open(): Promise<void> {
    await this.goto('/inventory.html');
  }

  /** `timeout` lets slow-by-design users (performance_glitch_user) opt in to a longer wait. */
  async expectLoaded(options?: { timeout?: number }): Promise<void> {
    await expect(this.page).toHaveURL(/inventory\.html/, options);
    await expect(this.list).toBeVisible(options);
  }

  private item(name: string): Locator {
    return this.items.filter({ has: this.names.getByText(name, { exact: true }) });
  }

  async addToCart(name: string): Promise<void> {
    await this.item(name).getByRole('button', { name: 'Add to cart' }).click();
  }

  async removeFromCart(name: string): Promise<void> {
    await this.item(name).getByRole('button', { name: 'Remove' }).click();
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption({ label: option });
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  /** Reads the current order once the list has rendered (the count assertion retries). */
  async currentNames(): Promise<string[]> {
    await expect(this.names).not.toHaveCount(0);
    return this.names.allTextContents();
  }

  async currentPrices(): Promise<number[]> {
    await expect(this.prices).not.toHaveCount(0);
    return (await this.prices.allTextContents()).map(parsePrice);
  }

  async priceOf(name: string): Promise<number> {
    const text = await this.item(name).getByTestId('inventory-item-price').innerText();
    return parsePrice(text);
  }

  async imageSources(): Promise<(string | null)[]> {
    await expect(this.images).not.toHaveCount(0);
    return this.images.evaluateAll((els) => els.map((el) => el.getAttribute('src')));
  }

  async expectNamesInOrder(expected: string[]): Promise<void> {
    await expect(this.names).toHaveText(expected);
  }

  async expectPricesInOrder(expected: number[]): Promise<void> {
    await expect(this.prices).toHaveText(expected.map((p) => `$${p.toFixed(2)}`));
  }

  async expectCartCount(count: number): Promise<void> {
    if (count === 0) await expect(this.cartBadge).toHaveCount(0);
    else await expect(this.cartBadge).toHaveText(String(count));
  }

  async expectInCart(name: string): Promise<void> {
    await expect(this.item(name).getByRole('button', { name: 'Remove' })).toBeVisible();
  }

  async expectNotInCart(name: string): Promise<void> {
    await expect(this.item(name).getByRole('button', { name: 'Add to cart' })).toBeVisible();
  }
}

function parsePrice(text: string): number {
  return Number(text.replace('$', ''));
}
