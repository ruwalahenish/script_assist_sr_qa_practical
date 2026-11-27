import { test } from '@fixtures/saucedemo';
import { credentialsFor, PRODUCTS } from '@data/saucedemo';

// performance_glitch_user takes ~5s to sign in, which is longer than the global 5s expect timeout.
// Instead of raising global timeouts, only the one assertion that waits on the slow step is widened.
const GLITCH_LOGIN_TIMEOUT = 15_000;

test(
  'performance_glitch_user can sign in and shop despite slow responses',
  { tag: ['@regression', '@role-performance-glitch'] },
  async ({ loginPage, inventoryPage }) => {
    const { username, password } = credentialsFor('performanceGlitch');

    await loginPage.open();
    await loginPage.login(username, password);

    await test.step('inventory eventually loads (scoped timeout)', async () => {
      await inventoryPage.expectLoaded({ timeout: GLITCH_LOGIN_TIMEOUT });
    });

    await test.step('normal actions stay within default timeouts', async () => {
      await inventoryPage.addToCart(PRODUCTS.backpack);
      await inventoryPage.expectCartCount(1);
    });
  },
);
