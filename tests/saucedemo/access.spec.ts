import { test } from '@fixtures/saucedemo';

const PROTECTED_PATHS = ['/inventory.html', '/cart.html', '/checkout-step-one.html'];

// No role: the browser context has no session cookie.
test(
  'protected pages redirect to the login page when signed out',
  { tag: ['@smoke'] },
  async ({ page, loginPage }) => {
    for (const path of PROTECTED_PATHS) {
      await test.step(`GET ${path}`, async () => {
        await page.goto(path);
        await loginPage.expectVisible();
        await loginPage.expectError(`You can only access '${path}' when you are logged in.`);
      });
    }
  },
);
