# Playwright + TypeScript Test Automation Framework

[![Playwright](https://github.com/ruwalahenish/script_assist_sr_qa_practical/actions/workflows/playwright.yml/badge.svg)](https://github.com/ruwalahenish/script_assist_sr_qa_practical/actions/workflows/playwright.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Node](https://img.shields.io/badge/Node-%E2%89%A5%2018-339933?logo=node.js&logoColor=white)

A small, config-driven end-to-end test framework. One setup tests **three public apps**: UI tests for
[Sauce Demo](https://www.saucedemo.com), API tests for [Restful-Booker](https://restful-booker.herokuapp.com),
and UI tests for [TodoMVC](https://demo.playwright.dev/todomvc).
It was built as a Senior QA Automation Engineer take-home assignment, with the focus on design quality
and judgment more than on test count.

## Contents

- [Highlights](#highlights)
- [Quick start](#quick-start)
- [Running tests](#running-tests)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [Test coverage](#test-coverage)
- [API notes](#api-notes-restful-booker)
- [Onboarding a third app](#onboarding-a-third-app)
- [CI/CD](#cicd)
- [Reliability](#reliability)
- [Design decisions](#design-decisions)
- [Assignment checklist](#assignment-checklist)
- [Known limits and next steps](#known-limits-and-next-steps)
- [More documents](#more-documents)

## Highlights

- **Multi-app, config-driven.** Apps are described once in a typed registry. `APP=todomvc npx playwright test` runs a single app.
- **Fast, independent UI tests.** A role fixture logs in once per role per worker and reuses `storageState`.
- **Stable locators, no hard waits.** Role, label, placeholder and test-id locators with web-first assertions. ESLint bans `waitForTimeout`.
- **Reliable API tests.** Token-auth client, Zod schema checks, and a data fixture that always cleans up, even when a test fails.
- **Honest defect tracking.** Known `problem_user` bugs are asserted as correct behaviour and marked `test.fail()`, so the suite stays green and the bugs stay visible.
- **CI included.** GitHub Actions runs smoke tests on pull requests and the full suite nightly, with cached dependencies, an HTML report and failure artifacts.
- **Strict tooling.** TypeScript `strict`, ESLint, Prettier and a single `npm run check` command.

## Quick start

Requirements: **Node 18 or newer** (developed on Node 22).

```bash
git clone https://github.com/ruwalahenish/script_assist_sr_qa_practical.git
cd script_assist_sr_qa_practical

npm ci
npx playwright install chromium
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm test
```

`.env` is git-ignored. The values in `.env.example` are the **public demo credentials** published by the apps.
No real secrets are committed. If a variable is missing, the run stops at the start with a clear message.

Open the report after a run:

```bash
npm run report
```

## Running tests

| Goal                      | Command                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Everything                | `npm test`                                                                                                         |
| One app                   | `APP=saucedemo npx playwright test` (also `todomvc`, `booker`)                                                     |
| One app on Windows        | `npx cross-env APP=todomvc playwright test`                                                                        |
| All UI / all API          | `npm run test:ui` / `npm run test:api`                                                                             |
| One project               | `npx playwright test --project=saucedemo-ui`                                                                       |
| By tag                    | `npm run test:smoke` / `npm run test:regression`                                                                   |
| By role                   | `npx playwright test --grep @role-standard` (also `@role-locked-out`, `@role-problem`, `@role-performance-glitch`) |
| One file or one test      | `npx playwright test tests/saucedemo/login.spec.ts -g "locked-out"`                                                |
| Repeat to find flakiness  | `npx playwright test --repeat-each=5 --workers=4`                                                                  |
| Interactive / debug       | `npx playwright test --ui` / `npx playwright test --debug`                                                         |
| Typecheck + lint + format | `npm run check`                                                                                                    |

Other scripts: `npm run lint:fix`, `npm run format`.

## How it works

### Layers

```mermaid
flowchart TD
    T["Tests<br/>tests/**/*.spec.ts<br/>what to verify, tags, steps"]
    F["Fixtures<br/>src/fixtures<br/>logged-in page, page objects,<br/>API client, data cleanup"]
    P["Page objects<br/>src/pages<br/>locators, actions, assertions"]
    A["API client + schemas<br/>src/api (Zod)"]
    D["Test data<br/>src/data"]
    C["Config<br/>src/config/env.ts + apps.ts"]
    PW["playwright.config.ts<br/>one project per app"]

    T --> F
    F --> P
    F --> A
    F --> D
    P --> C
    A --> C
    D --> C
    C --> PW
```

### Choosing an app

```mermaid
flowchart TD
    S["APP=todomvc npx playwright test"] --> E{"Environment valid?<br/>checked with Zod"}
    E -- "no" --> X1["Stop with a clear error"]
    E -- "yes" --> Q{"APP value known?"}
    Q -- "unknown" --> X2["Stop and list valid apps"]
    Q -- "empty" --> ALL["Run all apps"]
    Q -- "known" --> ONE["Build project 'todomvc-ui'"]
    ONE --> RUN["Run tests/todomvc in parallel workers"]
    ALL --> RUN
    RUN --> R["HTML report<br/>trace + screenshot on failure"]
```

### Role fixture: log in once per role per worker

```mermaid
flowchart TD
    A["test.use({ role: 'standard' })"] --> B{"Worker already has a<br/>session for this role?"}
    B -- "yes" --> D
    B -- "no" --> C["Open temporary context<br/>log in through the login page<br/>wait for the product list<br/>save storageState"]
    C --> D["New browser context for this test<br/>starts logged in with an empty cart"]
    D --> E["Test runs, then the context is discarded<br/>nothing is shared with other tests"]
```

Sauce Demo stores the session in a cookie and the cart in `localStorage`. The state is saved right after login,
before any cart action, so every test starts clean and tests can run in parallel.

### API data lifecycle

```mermaid
flowchart LR
    T1["Get token once<br/>per worker"] --> T2["bookings.create()<br/>POST /booking, id tracked"]
    T2 --> T3["Test body<br/>read, update, delete"]
    T3 --> T4["finally: DELETE every tracked id<br/>runs even if the test failed"]
```

## Project structure

```
.
├── .github/workflows/playwright.yml   CI pipeline
├── docs/
│   ├── TRIAGE.md                      Part 6: flaky spec review + PR comments
│   ├── RELIABILITY.md                 repeat-each run results and root causes
│   └── AI_USAGE.md                    AI tools used, one miss, one time saver
├── src/
│   ├── config/
│   │   ├── env.ts                     validated environment variables (Zod)
│   │   └── apps.ts                    typed app registry (URL, roles, tags, test globs)
│   ├── pages/
│   │   ├── base/BasePage.ts
│   │   ├── saucedemo/                 Login, Inventory, Cart, Checkout pages
│   │   └── todomvc/TodoPage.ts
│   ├── api/
│   │   ├── BookerClient.ts            reusable client with token auth
│   │   └── schemas.ts                 Zod response schemas
│   ├── fixtures/
│   │   ├── saucedemo.ts               role + storageState, page objects
│   │   ├── booker.ts                  token + create/cleanup of bookings
│   │   └── todomvc.ts
│   ├── data/                          typed test data and factories
│   └── utils/schema.ts                response parser with readable schema errors
├── tests/
│   ├── saucedemo/                     login, inventory, checkout, access, performance, problem-user
│   ├── api/booker/                    lifecycle, negative cases
│   ├── todomvc/
│   └── triage/cart.fixed.spec.ts      corrected version of the flaky spec
├── playwright.config.ts
├── eslint.config.mjs   tsconfig.json   .prettierrc   .env.example
└── package.json
```

## Configuration

All settings come from environment variables (`.env` locally, CI variables in pipelines).

| Variable             | Purpose                                                  | Value in `.env.example`                |
| -------------------- | -------------------------------------------------------- | -------------------------------------- |
| `SAUCEDEMO_BASE_URL` | Sauce Demo URL                                           | `https://www.saucedemo.com`            |
| `SAUCEDEMO_PASSWORD` | Shared password for all Sauce Demo users (public)        | `secret_sauce`                         |
| `BOOKER_BASE_URL`    | Restful-Booker URL                                       | `https://restful-booker.herokuapp.com` |
| `BOOKER_USERNAME`    | API admin user (public in the API docs)                  | `admin`                                |
| `BOOKER_PASSWORD`    | API admin password (public in the API docs)              | `password123`                          |
| `TODOMVC_BASE_URL`   | TodoMVC URL                                              | `https://demo.playwright.dev/todomvc`  |
| `APP`                | Optional: run one app (`saucedemo`, `todomvc`, `booker`) | empty means all apps                   |

Playwright defaults (see `playwright.config.ts`):

| Setting             | Value                                                   |
| ------------------- | ------------------------------------------------------- |
| Test timeout        | 30 s (API project: 60 s)                                |
| `expect` timeout    | 5 s                                                     |
| Action / navigation | 10 s / 30 s                                             |
| Retries             | local 0, CI 2 (API: local 1, CI 3)                      |
| Parallelism         | `fullyParallel`, CI uses 2 workers                      |
| Failure artifacts   | trace `retain-on-failure`, screenshot `only-on-failure` |

## Test coverage

**31 tests** in total.

| App / area                 | Project        | Tests | What is covered                                                                                                                       |
| -------------------------- | -------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Sauce Demo: core           | `saucedemo-ui` | 9     | Login (success, wrong password, locked-out), sorting, add/remove, end-to-end purchase, checkout validation, protected URLs, slow user |
| Sauce Demo: `problem_user` | `saucedemo-ui` | 5     | Documented defects, each marked `test.fail()` with a bug annotation                                                                   |
| Part 6 corrected spec      | `saucedemo-ui` | 2     | Fixed version of the flaky cart spec (`tests/triage`)                                                                                 |
| Restful-Booker             | `booker-api`   | 11    | Auth, full create/read/PUT/PATCH/delete lifecycle, invalid token, invalid payload, non-existent ID, schema checks                     |
| TodoMVC                    | `todomvc-ui`   | 4     | Add, complete and filter, rename, delete                                                                                              |

The brief asks for 8 to 10 Sauce Demo tests and a separate `problem_user` file. The 9 core tests satisfy the first;
the defect file is a separate deliverable.

**Tags:** every test is `@smoke` (9 tests, run on pull requests) or `@regression` (run with everything nightly).
Role tags such as `@role-standard` let you run by user role.

**Slow user:** `performance_glitch_user` needs about 5 seconds to log in, which is longer than the 5 s `expect` default.
Only that one assertion waits up to 15 s. Global timeouts are not raised.

**`problem_user` defects documented:**

1. Every product shows the same placeholder image.
2. The sort dropdown does not change the order.
3. Add to cart does nothing for most items (only the first two work).
4. Remove does not remove an item.
5. On checkout, typing in Last Name writes into First Name.

## API notes (Restful-Booker)

The service is shared, resets, and sleeps, so no test depends on existing data. Each test creates its own booking
with a unique name and the fixture deletes it afterwards. These behaviours were checked against the live service
and are asserted in the tests:

| Situation                                         | Real response                                |
| ------------------------------------------------- | -------------------------------------------- |
| `POST /auth` with bad credentials                 | `200` with `{ "reason": "Bad credentials" }` |
| `DELETE` a booking                                | `201 Created`                                |
| `PUT` / `PATCH` / `DELETE` with a bad or no token | `403 Forbidden`                              |
| `POST /booking` with missing fields               | `500` (400 would be correct)                 |
| `PUT /booking/:id` with an incomplete body        | `400 Bad Request`                            |
| `GET` an unknown ID                               | `404 Not Found`                              |
| `PUT` / `PATCH` / `DELETE` an unknown ID          | `405 Method Not Allowed`                     |

The invalid-POST test asserts "rejected (400 or 500)", so it stays valid if the service is later fixed.

## Onboarding a third app

1. Add its URL (and credentials, if needed) to `.env.example` and to the schema in `src/config/env.ts`.
2. Add an entry in `src/config/apps.ts` (`id`, `kind: 'ui' | 'api'`, `baseURL`, `testMatch`, `roles`, `tags`,
   optional `testIdAttribute`) and add it to the `APPS` array.
3. Create page objects in `src/pages/<app>/` (extend `BasePage`), or an API client in `src/api/`.
4. Add `src/fixtures/<app>.ts` to expose them. Copy `todomvc.ts`; add a role/session store only if the app has login.
5. Write specs under `tests/<app>/` and tag them `@smoke` or `@regression`.
6. Run it: `APP=<id> npx playwright test`. CI picks it up through the registry.

## CI/CD

Workflow: [`.github/workflows/playwright.yml`](.github/workflows/playwright.yml)

```mermaid
flowchart TD
    PR["Pull request"] --> SM
    PU["Push to main"] --> SM
    NI["Nightly 02:00 UTC"] --> FU
    MA["Manual run<br/>(smoke or all)"] --> SM
    MA --> FU
    SM["Run smoke only<br/>--grep @smoke"] --> UP
    FU["Run full suite"] --> UP
    UP["Upload HTML report (always)<br/>Upload traces + screenshots (on failure)"]
```

- Dependencies are cached (`actions/setup-node` for npm, plus a Playwright browser cache keyed by the lock file).
- A new push cancels the older run on the same branch. The job times out after 20 minutes.
- `forbidOnly` is on in CI, so a stray `test.only` cannot silently skip tests.
- The values copied from `.env.example` are public demo logins. Real secrets should come from GitHub Secrets.

**Successful run** (smoke suite, push to `main`, report artifact uploaded):
[Actions run 45946555209](https://github.com/ruwalahenish/script_assist_sr_qa_practical/actions/runs/45946555209)

The nightly and pull-request triggers use the same job with a different suite value. They are configured but were
not run in that execution. Use **Actions → Playwright → Run workflow** with `suite: all` to run the full suite.

## Reliability

`npx playwright test --repeat-each=5 --workers=4` (all 31 tests × 5, local, Chromium, local retries 0):
**155 passed, 0 failed, 0 flaky.** This is one run against shared public services, not proof that flakes can never
happen. Details, and the one real bug found while building (a `testIdAttribute` issue in the login fixture),
are in [`docs/RELIABILITY.md`](docs/RELIABILITY.md).

## Design decisions

- **Config-driven multi-app.** `src/config/apps.ts` describes each app. `playwright.config.ts` turns the selected apps
  into one Playwright project each, named `<app>-<kind>` (for example `saucedemo-ui`, `booker-api`), so
  `--project=*-ui` and `--project=*-api` select by kind. No test code is copied between apps.
- **Lean page objects.** Page objects own their locators, actions and web-first `expect*` methods, so specs read as
  intent. There is no extra "module" layer: it was not needed at this size.
- **Role fixture with `storageState`.** One login per role per worker; each test still gets its own fresh context.
- **No hard waits.** Enforced by an ESLint rule. Slow cases get a scoped timeout, not a global one.
- **API client returns raw responses.** Negative tests need the status and body. Zod validates the happy-path bodies,
  and `parseBody` reports every bad field in one readable error.
- **Cleanup in fixture teardown.** It runs after the test even if the test failed.
- **Defects stay visible.** `test.fail()` keeps the suite green and turns red when a bug is fixed, which is the signal
  to remove the marker.

## Assignment checklist

| Part | Requirement                                                  | Where                                                                                             |
| ---- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 1    | Framework foundation                                         | `src/`, `playwright.config.ts`, `eslint.config.mjs`, `.env.example`                               |
| 2    | UI tests (Sauce Demo), role fixture, slow user, problem user | `tests/saucedemo/`, `src/fixtures/saucedemo.ts`, `src/pages/saucedemo/`                           |
| 3    | API tests (Restful-Booker), schemas, test data fixture       | `tests/api/booker/`, `src/api/`, `src/fixtures/booker.ts`                                         |
| 4    | Second app and config, onboarding steps                      | `src/config/apps.ts`, `tests/todomvc/`, [Onboarding](#onboarding-a-third-app)                     |
| 5    | CI pipeline and reporting                                    | `.github/workflows/playwright.yml`, [CI/CD](#cicd)                                                |
| 6    | Flaky test review, corrected spec, reliability run           | [`docs/TRIAGE.md`](docs/TRIAGE.md), `tests/triage/`, [`docs/RELIABILITY.md`](docs/RELIABILITY.md) |
| 7    | AI usage note                                                | [`docs/AI_USAGE.md`](docs/AI_USAGE.md)                                                            |

## Known limits and next steps

Left out on purpose because the work was time-boxed:

- Only Chromium runs. Firefox, WebKit and mobile viewports are not covered.
- No test sharding. The full suite finishes in well under a minute locally.
- No visual, accessibility or load testing.
- Checkout validation covers the three required fields only. No API boundary-value tests.
- The tests use live public sites, so they depend on those sites being available.

What I would do with more time:

- Run Sauce Demo and TodoMVC from self-hosted copies, or mock them in CI, to remove the public-server dependency.
- Use strict Zod schemas (`strictObject`) so unexpected response fields fail loudly.
- Publish the HTML report to GitHub Pages and track flaky tests over the nightly history.
- Add a nightly browser matrix and an alert for nightly failures.
- Add a cleanup job for leftover test bookings.

## More documents

- [`docs/TRIAGE.md`](docs/TRIAGE.md): flaky test analysis, ranked problems, PR review comments, corrected spec
- [`docs/RELIABILITY.md`](docs/RELIABILITY.md): the `--repeat-each=5 --workers=4` results and root causes
- [`docs/AI_USAGE.md`](docs/AI_USAGE.md): AI tools used, one example where AI was wrong, one example where it saved time
