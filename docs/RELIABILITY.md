# Reliability report

## Command

```
npx playwright test --repeat-each=5 --workers=4
```

Run locally on Windows, Node 22, Playwright 1.65, Chromium, against the live public sites. Local retries
are 0, so a retry could not hide a flake. The run included all three apps (31 tests x 5 = 155 executions).

## Result

**155 passed, 0 failed, 0 flaky** (1.5 minutes). I am reporting this as one run, not as proof that the
suite can never flake: these are shared public services and I could only sample them.

## What the first runs did find (before the final state)

My first full run of the Sauce Demo suite had **4 failures out of 14**: every test using the `standard`
role failed in the session-bootstrap fixture with `getByTestId('inventory-list')` not found.

- **Root cause:** the per-worker login creates its own browser context in a worker-scoped fixture.
  Playwright applies the `testIdAttribute` option (Sauce Demo uses `data-test`, not `data-testid`) in a
  _test-scoped_ setup step, which had not run yet, so `getByTestId` searched for the wrong attribute.
- **Fix:** the attribute is now part of the per-app config. The session bootstrap sets it explicitly, and the
  Playwright project uses the same value.

## Risks I designed against

| Risk                                                            | Design                                                                                                                                                                                                                                         |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shared state between tests and workers                          | Every test gets a fresh browser context. Sauce Demo cart and TodoMVC todos live in per-context `localStorage`. API tests create their own bookings with unique names.                                                                          |
| Login cost and rate limits                                      | One login per role per worker (cached `storageState`), not per test.                                                                                                                                                                           |
| `performance_glitch_user` (about 5.1s login against 5s default) | A scoped 15s timeout on that single assertion. Global timeouts unchanged.                                                                                                                                                                      |
| Race on render                                                  | No `waitForTimeout` (ESLint rule enforces it), no unguarded `count()`/`textContent()` reads (reads happen only after an assertion has waited for the list); web-first assertions retry. Expected orders and prices are derived, not hardcoded. |
| Restful-Booker resets, sleeps and returns odd status codes      | Own data per test, cleanup in fixture teardown (runs on failure), longer API timeout and extra retries, status quirks documented in the tests.                                                                                                 |
| Cleanup leaking data on failure                                 | `finally` block in the `bookings` fixture deletes everything created or tracked; "already deleted" (405) is tolerated.                                                                                                                         |
| Order dependence                                                | `fullyParallel: true`; no serial mode anywhere.                                                                                                                                                                                                |

## Not covered

Only Chromium was run. CI retries (2) can mask a flake, so the HTML report should be checked for tests
marked flaky. The live apps may change or be down independently of this code.
