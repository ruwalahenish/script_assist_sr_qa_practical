import { test } from '@fixtures/saucedemo';
import { credentialsFor, INVALID_PASSWORD } from '@data/saucedemo';

// No role: these tests start signed out, on purpose.
test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test(
    'standard user can sign in and lands on the inventory',
    { tag: ['@smoke', '@role-standard'] },
    async ({ loginPage, inventoryPage }) => {
      const { username, password } = credentialsFor('standard');
      await loginPage.login(username, password);
      await inventoryPage.expectLoaded();
    },
  );

  test(
    'wrong password shows an error and keeps the user on the login page',
    { tag: ['@regression', '@role-standard'] },
    async ({ loginPage }) => {
      await loginPage.login(credentialsFor('standard').username, INVALID_PASSWORD);
      await loginPage.expectError('Username and password do not match any user in this service');
      await loginPage.expectVisible();
    },
  );

  test(
    'locked-out user is refused with a clear message',
    { tag: ['@regression', '@role-locked-out'] },
    async ({ loginPage }) => {
      const { username, password } = credentialsFor('lockedOut');
      await loginPage.login(username, password);
      await loginPage.expectError('Sorry, this user has been locked out.');
      await loginPage.expectVisible();
    },
  );
});
