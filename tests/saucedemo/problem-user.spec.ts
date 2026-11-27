import { test, expect } from '@fixtures/saucedemo';
import { PRODUCTS, validCheckoutInfo } from '@data/saucedemo';
import { SORT } from '@pages/saucedemo/InventoryPage';

/**
 * Living bug report for problem_user.
 *
 * Each test asserts the CORRECT behaviour and is marked test.fail(): the suite stays green while
 * the defect exists, and turns red ("expected to fail but passed") the day the bug is fixed, which
 * is the signal to delete the marker. Defects below were observed manually on the live site.
 */
test.describe('problem_user known defects', () => {
  test.use({ role: 'problem' });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
    await inventoryPage.expectLoaded();
  });

  test(
    'DEFECT-1: every product shows its own image',
    {
      tag: ['@regression', '@role-problem'],
      annotation: {
        type: 'bug',
        description: 'All products render the same placeholder image (sl-404).',
      },
    },
    async ({ inventoryPage }) => {
      test.fail();
      const sources = await inventoryPage.imageSources();
      expect(new Set(sources).size).toBe(sources.length);
    },
  );

  test(
    'DEFECT-2: sorting reorders the list',
    {
      tag: ['@regression', '@role-problem'],
      annotation: { type: 'bug', description: 'Sort dropdown does not change the item order.' },
    },
    async ({ inventoryPage }) => {
      test.fail();
      const names = await inventoryPage.currentNames();
      await inventoryPage.sortBy(SORT.nameDesc);
      await inventoryPage.expectNamesInOrder([...names].sort().reverse());
    },
  );

  test(
    'DEFECT-3: every product can be added to the cart',
    {
      tag: ['@regression', '@role-problem'],
      annotation: {
        type: 'bug',
        description:
          'Add to cart does nothing for Bolt T-Shirt (and other items after the first two).',
      },
    },
    async ({ inventoryPage }) => {
      test.fail();
      await inventoryPage.addToCart(PRODUCTS.boltTShirt);
      await inventoryPage.expectInCart(PRODUCTS.boltTShirt);
      await inventoryPage.expectCartCount(1);
    },
  );

  test(
    'DEFECT-4: a product can be removed from the cart',
    {
      tag: ['@regression', '@role-problem'],
      annotation: {
        type: 'bug',
        description: 'Remove button leaves the item in the cart and the badge unchanged.',
      },
    },
    async ({ inventoryPage }) => {
      test.fail();
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.expectCartCount(1);
      await inventoryPage.removeFromCart(PRODUCTS.backpack);
      await inventoryPage.expectCartCount(0);
    },
  );

  test(
    'DEFECT-5: checkout last name field keeps what the user typed',
    {
      tag: ['@regression', '@role-problem'],
      annotation: {
        type: 'bug',
        description: 'Typing in Last Name overwrites First Name and leaves Last Name empty.',
      },
    },
    async ({ inventoryPage, cartPage, checkoutPage }) => {
      test.fail();
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.openCart();
      await cartPage.checkout();
      await checkoutPage.fillInfo(validCheckoutInfo);
      await checkoutPage.expectFieldValues(validCheckoutInfo);
    },
  );
});
