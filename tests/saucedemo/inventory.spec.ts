import { test } from '@fixtures/saucedemo';
import { PRODUCTS } from '@data/saucedemo';
import { SORT } from '@pages/saucedemo/InventoryPage';

test.describe('Inventory', () => {
  test.use({ role: 'standard' });

  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
    await inventoryPage.expectLoaded();
  });

  test(
    'products can be sorted by name and by price',
    { tag: ['@regression', '@role-standard'] },
    async ({ inventoryPage }) => {
      // Expected orders are derived from the page's own data, not hardcoded.
      const names = await inventoryPage.currentNames();
      const prices = await inventoryPage.currentPrices();

      await test.step('Name (Z to A)', async () => {
        await inventoryPage.sortBy(SORT.nameDesc);
        await inventoryPage.expectNamesInOrder([...names].sort().reverse());
      });

      await test.step('Price (low to high)', async () => {
        await inventoryPage.sortBy(SORT.priceAsc);
        await inventoryPage.expectPricesInOrder([...prices].sort((a, b) => a - b));
      });

      await test.step('Price (high to low)', async () => {
        await inventoryPage.sortBy(SORT.priceDesc);
        await inventoryPage.expectPricesInOrder([...prices].sort((a, b) => b - a));
      });

      await test.step('Name (A to Z)', async () => {
        await inventoryPage.sortBy(SORT.nameAsc);
        await inventoryPage.expectNamesInOrder([...names].sort());
      });
    },
  );

  test(
    'items can be added to and removed from the cart',
    { tag: ['@smoke', '@role-standard'] },
    async ({ inventoryPage, cartPage }) => {
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.addToCart(PRODUCTS.bikeLight);
      await inventoryPage.expectCartCount(2);
      await inventoryPage.expectInCart(PRODUCTS.backpack);

      await inventoryPage.removeFromCart(PRODUCTS.backpack);
      await inventoryPage.expectCartCount(1);
      await inventoryPage.expectNotInCart(PRODUCTS.backpack);

      await inventoryPage.openCart();
      await cartPage.expectItems([PRODUCTS.bikeLight]);
    },
  );
});
