import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../base/BasePage';

export class LoginPage extends BasePage {
  private readonly username: Locator = this.page.getByPlaceholder('Username');
  private readonly password: Locator = this.page.getByPlaceholder('Password');
  private readonly loginButton: Locator = this.page.getByRole('button', { name: 'Login' });
  private readonly error: Locator = this.page.getByTestId('error');

  async open(): Promise<void> {
    await this.goto('/');
  }

  async login(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  async expectVisible(): Promise<void> {
    await expect(this.loginButton).toBeVisible();
    await expect(this.page).toHaveURL(/\/$/);
  }

  async expectError(message: string | RegExp): Promise<void> {
    await expect(this.error).toContainText(message);
  }
}
