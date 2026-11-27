import { defineConfig, devices, type Project } from '@playwright/test';
import { selectedApps, type AppConfig } from './src/config/apps';

const isCI = !!process.env.CI;

/** One Playwright project per app, named `<app>-<kind>` (e.g. saucedemo-ui, booker-api). */
function toProject(app: AppConfig): Project {
  const base = { name: `${app.id}-${app.kind}`, testMatch: [...app.testMatch] };

  if (app.kind === 'api') {
    return {
      ...base,
      // The hosted API sleeps and resets, so it gets more tolerance than UI tests.
      timeout: 60_000,
      retries: isCI ? 3 : 1,
      use: { baseURL: app.baseURL },
    };
  }
  return {
    ...base,
    use: {
      ...devices['Desktop Chrome'],
      baseURL: app.baseURL,
      ...(app.testIdAttribute && { testIdAttribute: app.testIdAttribute }),
    },
  };
}

export default defineConfig({
  testDir: './tests',
  // Global defaults stay conservative; slow cases get scoped timeouts in the test itself.
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [['github'], ['html', { open: 'never' }], ['list']]
    : [['html', { open: 'never' }], ['list']],
  use: {
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: selectedApps().map(toProject),
});
