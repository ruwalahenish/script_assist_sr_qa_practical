import { test as base, selectors, type Browser, type BrowserContext } from '@playwright/test';
import { saucedemo } from '@config/apps';
import { credentialsFor, type SauceRole } from '@data/saucedemo';
import { LoginPage } from '@pages/saucedemo/LoginPage';
import { InventoryPage } from '@pages/saucedemo/InventoryPage';
import { CartPage } from '@pages/saucedemo/CartPage';
import { CheckoutPage } from '@pages/saucedemo/CheckoutPage';

type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>;

/** performance_glitch_user needs ~5s to sign in; give the session bootstrap explicit headroom. */
const SESSION_LOGIN_TIMEOUT = 20_000;

/**
 * Logs in at most once per role per worker and hands out the resulting storageState.
 * Sauce Demo keeps the session in a cookie and the cart in localStorage, so a state captured
 * straight after login contains an empty cart: every test starts clean and stays independent.
 */
class SessionStore {
  private readonly cache = new Map<SauceRole, Promise<StorageState>>();

  constructor(private readonly browser: Browser) {}

  get(role: SauceRole): Promise<StorageState> {
    let session = this.cache.get(role);
    if (!session) {
      session = this.login(role).catch((error: unknown) => {
        this.cache.delete(role); // do not cache failures
        throw error;
      });
      this.cache.set(role, session);
    }
    return session;
  }

  private async login(role: SauceRole): Promise<StorageState> {
    // Worker fixtures can run before the per-test setup that applies this option, so set it here.
    if (saucedemo.testIdAttribute) selectors.setTestIdAttribute(saucedemo.testIdAttribute);
    const context = await this.browser.newContext({ baseURL: saucedemo.baseURL });
    try {
      const page = await context.newPage();
      const loginPage = new LoginPage(page);
      const { username, password } = credentialsFor(role);
      await loginPage.open();
      await loginPage.login(username, password);
      await new InventoryPage(page).expectLoaded({ timeout: SESSION_LOGIN_TIMEOUT });
      return await context.storageState();
    } finally {
      await context.close();
    }
  }
}

type Options = {
  /** Set with test.use({ role }) to start the test already signed in as that role. */
  role: SauceRole | undefined;
};
type WorkerFixtures = { sessions: SessionStore };
type TestFixtures = {
  loginPage: LoginPage;
  inventoryPage: InventoryPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
};

export const test = base.extend<Options & TestFixtures, WorkerFixtures>({
  role: [undefined, { option: true }],

  sessions: [
    async ({ browser }, use) => {
      await use(new SessionStore(browser));
    },
    { scope: 'worker' },
  ],

  // Overrides the built-in option: signed-in roles reuse the per-worker session, others start fresh.
  storageState: async ({ role, sessions }, use) => {
    await use(role ? await sessions.get(role) : undefined);
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
  cartPage: async ({ page }, use) => use(new CartPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
});

export { expect } from '@playwright/test';
