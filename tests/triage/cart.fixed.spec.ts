import { test } from '@fixtures/saucedemo';
import { PRODUCTS } from '@data/saucedemo';

/**
 * Corrected version of the junior engineer's spec (see docs/TRIAGE.md).
 * - No serial mode, no shared variable: each test is independent and parallel-safe.
 * - Signed in through the role fixture (storageState), not by retyping credentials.
 * - No hard waits and no forced clicks: web-first assertions and auto-waiting only.
 * - The expected price is read from the product the test added, not hardcoded.
 */
test.describe('Cart (triage: corrected spec)', () => {
  test.use({ role: 'standard' });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
    await inventoryPage.expectLoaded();
  });

  test(
    'adding an item shows exactly one item in the cart badge',
    { tag: ['@regression', '@role-standard'] },
    async ({ inventoryPage }) => {
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.expectCartCount(1);
    },
  );

  test(
    'cart shows the price of the item added and checkout can be started',
    { tag: ['@regression', '@role-standard'] },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      const price = await inventoryPage.priceOf(PRODUCTS.backpack);

      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.openCart();
      await cartPage.expectItems([PRODUCTS.backpack]);
      await cartPage.expectItemPrice(PRODUCTS.backpack, price);

      await cartPage.checkout();
      await checkoutPage.expectOnInformationStep();
    },
  );
});
