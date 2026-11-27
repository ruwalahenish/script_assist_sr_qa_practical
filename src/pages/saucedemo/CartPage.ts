import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../base/BasePage';

export class CartPage extends BasePage {
  private readonly names: Locator = this.page.getByTestId('inventory-item-name');
  private readonly checkoutButton: Locator = this.page.getByRole('button', { name: 'Checkout' });

  async expectItems(expected: string[]): Promise<void> {
    await expect(this.page).toHaveURL(/cart\.html/);
    await expect(this.names).toHaveText(expected);
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
