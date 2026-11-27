import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../base/BasePage';
import type { CheckoutInfo } from '@data/saucedemo';

export class CheckoutPage extends BasePage {
  private readonly firstName: Locator = this.page.getByPlaceholder('First Name');
  private readonly lastName: Locator = this.page.getByPlaceholder('Last Name');
  private readonly postalCode: Locator = this.page.getByPlaceholder('Zip/Postal Code');
  private readonly continueButton: Locator = this.page.getByRole('button', { name: 'Continue' });
  private readonly finishButton: Locator = this.page.getByRole('button', { name: 'Finish' });
  private readonly error: Locator = this.page.getByTestId('error');
  private readonly itemNames: Locator = this.page.getByTestId('inventory-item-name');
  private readonly subtotal: Locator = this.page.getByTestId('subtotal-label');
  private readonly confirmation: Locator = this.page.getByTestId('complete-header');

  /** Fills only the fields provided, so validation tests can leave others empty. */
  async fillInfo(info: Partial<CheckoutInfo>): Promise<void> {
    if (info.firstName !== undefined) await this.firstName.fill(info.firstName);
    if (info.lastName !== undefined) await this.lastName.fill(info.lastName);
    if (info.postalCode !== undefined) await this.postalCode.fill(info.postalCode);
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }

  async expectOnInformationStep(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-one\.html/);
  }

  async expectError(message: string): Promise<void> {
    await expect(this.error).toHaveText(message);
  }

  async expectFieldValues(info: CheckoutInfo): Promise<void> {
    await expect(this.firstName).toHaveValue(info.firstName);
    await expect(this.lastName).toHaveValue(info.lastName);
    await expect(this.postalCode).toHaveValue(info.postalCode);
  }

  async expectOverview(items: string[], itemTotal: number): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-step-two\.html/);
    await expect(this.itemNames).toHaveText(items);
    await expect(this.subtotal).toHaveText(`Item total: $${itemTotal.toFixed(2)}`);
  }

  async expectOrderComplete(): Promise<void> {
    await expect(this.page).toHaveURL(/checkout-complete\.html/);
    await expect(this.confirmation).toHaveText('Thank you for your order!');
  }
}
