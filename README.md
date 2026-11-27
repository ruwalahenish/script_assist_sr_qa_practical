# Script Assist QA take-home: Playwright + TypeScript framework

A small framework that tests three public apps through one config-driven setup:

| App                                                          | Type | Project        | Tests                   |
| ------------------------------------------------------------ | ---- | -------------- | ----------------------- |
| [Sauce Demo](https://www.saucedemo.com)                      | UI   | `saucedemo-ui` | 9 core + 5 problem_user |
| [Restful-Booker](https://restful-booker.herokuapp.com)       | API  | `booker-api`   | 11                      |
| [TodoMVC](https://demo.playwright.dev/todomvc)               | UI   | `todomvc-ui`   | 4                       |
| Part 6 corrected spec (`tests/triage`), runs with Sauce Demo | UI   | `saucedemo-ui` | 2                       |

Total 31 tests. The "9 core + problem_user" split is deliberate: the brief asks for 8-10 meaningful Sauce Demo tests and
a _separate_ problem_user file documenting defects, which I treat as its own deliverable.

CI status: see [CI](#ci) below.

## Setup (under 5 minutes)

Requires Node 18+ (developed on Node 22).

```bash
npm ci
npx playwright install chromium
cp .env.example .env      # public demo credentials; edit if needed
npm test
```

`.env` is git-ignored. The values in `.env.example` are the public demo credentials published by the apps.
Config is validated with zod on startup, so a missing variable fails fast with a clear message.

## Running tests

| Goal                              | Command                                                                                                            |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Everything                        | `npm test`                                                                                                         |
| One app                           | `APP=todomvc npx playwright test` (`saucedemo`, `todomvc`, `booker`)                                               |
| One app on Windows cmd/PowerShell | `npx cross-env APP=todomvc playwright test`                                                                        |
| By project kind                   | `npm run test:ui` / `npm run test:api`                                                                             |
| One project                       | `npx playwright test --project=saucedemo-ui`                                                                       |
| By tag                            | `npm run test:smoke` / `npm run test:regression`                                                                   |
| By role                           | `npx playwright test --grep @role-standard` (also `@role-locked-out`, `@role-problem`, `@role-performance-glitch`) |
| One file / test                   | `npx playwright test tests/saucedemo/login.spec.ts -g "locked-out"`                                                |
| Reliability check                 | `npx playwright test --repeat-each=5 --workers=4`                                                                  |
| Open the HTML report              | `npm run report`                                                                                                   |
| Debug                             | `npx playwright test --ui` or `--debug`                                                                            |
| Lint, format, types               | `npm run check` (`lint`, `format`, `typecheck`)                                                                    |

## Layout

```
src/
  config/     env.ts (validated env)  apps.ts (typed app registry)
  pages/      base/BasePage.ts, saucedemo/*, todomvc/*       page objects (locators + actions + assertions)
  api/        BookerClient.ts, schemas.ts (zod)
  fixtures/   saucedemo.ts (role/storageState), booker.ts (token + data cleanup), todomvc.ts
  data/       typed test data and factories
  utils/      schema.ts (zod response parser)
tests/        saucedemo/, api/booker/, todomvc/, triage/
docs/         TRIAGE.md, RELIABILITY.md, AI_USAGE.md
```

## Main design decisions

- **Config-driven multi-app.** `src/config/apps.ts` describes each app (id, kind, base URL, roles, tags,
  test globs). `playwright.config.ts` turns the selected apps (`APP=<id>`, default all) into one project each,
  named `<app>-<kind>`. No test code is copied between apps.
- **Lean page objects.** Locators are role/label/placeholder/test-id based. Page objects also own their web-first
  `expect*` methods, so specs read as intent. There is no extra "module" layer: I did not need it for this size.
- **Role fixture with `storageState`.** `test.use({ role: 'standard' })` starts a test already signed in. Login
  happens once per role per worker (cached promise in a worker-scoped fixture); the saved state holds an empty
  cart, and Sauce Demo's cart lives in per-context `localStorage`, so tests stay independent and parallel.
- **No hard waits.** ESLint bans `waitForTimeout`. Slow cases use scoped timeouts:
  `performance_glitch_user` (about 5s login) widens one assertion to 15s; global timeouts stay 30s/5s.
- **API layer.** `BookerClient` returns raw responses (so negative tests stay simple) and carries the token as a
  cookie. Zod schemas validate responses. The `bookings` fixture creates data and deletes it in a `finally`, so
  failed tests do not leak data. Nothing depends on existing data.
- **Known service quirks are documented in the tests**, not hidden: `/auth` returns 200 with a `reason` on bad
  credentials, DELETE returns 201, mutating an unknown id returns 405, an invalid POST returns 500.
- **problem_user defects** are asserted as _correct behaviour_ and marked `test.fail()` with annotations, so the suite
  is green while the bugs stay visible, and it will turn red when a bug gets fixed.
- **Defaults.** CI: 2 retries (3 for API); local: 0. `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`.
  `fullyParallel: true`.

## Onboarding a third app

1. Add its URL (and credentials, if any) to `.env.example` and to the schema in `src/config/env.ts`.
2. Add an entry in `src/config/apps.ts` (`id`, `kind: 'ui' | 'api'`, `baseURL`, `testMatch`, `roles`, `tags`,
   optional `testIdAttribute`) and add it to the `APPS` array.
3. Create page objects in `src/pages/<app>/` (extend `BasePage`), or an API client in `src/api/`.
4. Add a fixture file `src/fixtures/<app>.ts` that exposes them (copy `todomvc.ts`; add a role/session store only if
   the app has login).
5. Write specs under `tests/<app>/` and tag them `@smoke` or `@regression`.
6. Run it with `APP=<id> npx playwright test`. CI picks it up automatically through the registry.

## CI

`.github/workflows/playwright.yml`:

- **Pull requests and pushes to `main`:** smoke only (`--grep @smoke`).
- **Nightly (02:00 UTC) and manual "all":** the full suite.
- npm dependencies are cached through `actions/setup-node`; Playwright browsers are cached by lockfile hash.
- The HTML report is always uploaded; traces and screenshots are uploaded when a run fails.

Successful run (smoke suite on push to `main`, report artifact uploaded): https://github.com/ruwalahenish/script_assist_sr_qa_practical/actions/runs/45946555209

The nightly full-suite path and the pull-request trigger use the same job with a different `SUITE` value. They are configured but were not exercised in that run, so trigger "Run workflow" with `suite: all` (or open a PR) to see them.

## What I left out, and what I would do with more time

Left out on purpose (time-boxed to the 6-8 hours):

- Cross-browser runs (Firefox/WebKit) and mobile viewports. Only Chromium runs.
- Test sharding. A single local run of all 31 tests takes well under a minute, so it was not needed.
- Visual and accessibility checks, load testing.
- Per-field checkout validation beyond the three required fields; API boundary-value tests.

With more time:

- Run Sauce Demo and TodoMVC against self-hosted copies, so CI does not depend on public servers.
- Contract tests with strict schemas (`strictObject`) so unexpected response fields fail loudly.
- Publish the HTML report to GitHub Pages and add flaky-test tracking over the nightly history.
- Matrix over browsers nightly, plus a Slack/GitHub issue alert for nightly failures.

## Documents

- [`docs/TRIAGE.md`](docs/TRIAGE.md): flaky test analysis, PR review comments, corrected spec in `tests/triage/`
- [`docs/RELIABILITY.md`](docs/RELIABILITY.md): `--repeat-each=5 --workers=4` results and root cause of the issue found
- [`docs/AI_USAGE.md`](docs/AI_USAGE.md): AI tools used, one miss, one time saver
