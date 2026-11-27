import { env } from './env';

export type AppKind = 'ui' | 'api';
export type Tag = '@smoke' | '@regression';

export interface AppConfig {
  /** Stable id, used for `APP=<id>` and for Playwright project names (`<id>-<kind>`). */
  readonly id: string;
  readonly kind: AppKind;
  readonly baseURL: string;
  /** Attribute used by getByTestId() for this app (Sauce Demo uses data-test). */
  readonly testIdAttribute?: string;
  /** Globs (relative to ./tests) that belong to this app. */
  readonly testMatch: readonly string[];
  /** Named roles (UI apps with login). Value = username; the password comes from env. */
  readonly roles: Readonly<Record<string, string>>;
  /** Tags this app's tests may carry; lets CI pick suites per app. */
  readonly tags: readonly Tag[];
}

export const saucedemo = {
  id: 'saucedemo',
  kind: 'ui',
  baseURL: env.SAUCEDEMO_BASE_URL,
  testIdAttribute: 'data-test',
  // triage/ holds the corrected spec from Part 6, which targets Sauce Demo.
  testMatch: ['saucedemo/**/*.spec.ts', 'triage/**/*.spec.ts'],
  roles: {
    standard: 'standard_user',
    lockedOut: 'locked_out_user',
    problem: 'problem_user',
    performanceGlitch: 'performance_glitch_user',
  },
  tags: ['@smoke', '@regression'],
} as const satisfies AppConfig;

export const todomvc = {
  id: 'todomvc',
  kind: 'ui',
  baseURL: env.TODOMVC_BASE_URL,
  testMatch: ['todomvc/**/*.spec.ts'],
  roles: {}, // no authentication
  tags: ['@smoke', '@regression'],
} as const satisfies AppConfig;

export const booker = {
  id: 'booker',
  kind: 'api',
  baseURL: env.BOOKER_BASE_URL,
  testMatch: ['api/booker/**/*.spec.ts'],
  roles: {},
  tags: ['@smoke', '@regression'],
} as const satisfies AppConfig;

/** Registry: to onboard a new app, define it above and add it here (see README). */
export const APPS: readonly AppConfig[] = [saucedemo, todomvc, booker];

/** Resolves `APP=<id>`; unset means "all apps". Unknown ids fail loudly. */
export function selectedApps(appId: string | undefined = env.APP): readonly AppConfig[] {
  if (!appId) return APPS;
  const app = APPS.find((a) => a.id === appId);
  if (!app) {
    throw new Error(`Unknown APP="${appId}". Valid values: ${APPS.map((a) => a.id).join(', ')}`);
  }
  return [app];
}
