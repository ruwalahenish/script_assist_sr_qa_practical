import { test } from '@fixtures/saucedemo';
import { PRODUCTS, validCheckoutInfo } from '@data/saucedemo';

test.describe('Cart and checkout', () => {
  test.use({ role: 'standard' });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
    await inventoryPage.expectLoaded();
  });

  test(
    'user can complete an end-to-end purchase',
    { tag: ['@smoke', '@role-standard'] },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      const items = [PRODUCTS.backpack, PRODUCTS.onesie];
      const expectedTotal =
        (await inventoryPage.priceOf(items[0]!)) + (await inventoryPage.priceOf(items[1]!));

      await test.step('add items and open the cart', async () => {
        for (const item of items) await inventoryPage.addToCart(item);
        await inventoryPage.openCart();
        await cartPage.expectItems(items);
      });

      await test.step('enter shipping information', async () => {
        await cartPage.checkout();
        await checkoutPage.fillInfo(validCheckoutInfo);
        await checkoutPage.continue();
      });

      await test.step('review the order and finish', async () => {
        await checkoutPage.expectOverview(items, expectedTotal);
        await checkoutPage.finish();
        await checkoutPage.expectOrderComplete();
      });
    },
  );

  test(
    'checkout form rejects missing required fields one by one',
    { tag: ['@regression', '@role-standard'] },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.openCart();
      await cartPage.checkout();

      await test.step('first name is required', async () => {
        await checkoutPage.continue();
        await checkoutPage.expectError('Error: First Name is required');
      });

      await test.step('last name is required', async () => {
        await checkoutPage.fillInfo({ firstName: validCheckoutInfo.firstName });
        await checkoutPage.continue();
        await checkoutPage.expectError('Error: Last Name is required');
      });

      await test.step('postal code is required', async () => {
        await checkoutPage.fillInfo({ lastName: validCheckoutInfo.lastName });
        await checkoutPage.continue();
        await checkoutPage.expectError('Error: Postal Code is required');
      });

      await checkoutPage.expectOnInformationStep();
    },
  );
});
