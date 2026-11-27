# Part 6: Flaky test triage and code review

The spec under review (from the assignment) has two tests, `add item and verify cart` and
`checkout shows correct price`, running in serial mode and sharing a module-level `cartCount`.

## What I observed when I ran it

I ran the spec unchanged against the live site (`--repeat-each=3 --workers=4 --retries=0`).

- **Test 1** passed 3/3. The 3-second sleep hides the race described below, it does not fix it.
- **Test 2** failed 3/3, every time: `locator.textContent: Timeout 10000ms exceeded`, waiting for
  `.inventory_item_price`. A fresh browser context has no session cookie, so Sauce Demo redirects
  `/cart.html` to the login page and no price ever appears.

So in my environment test 2 was not randomly flaky, it was deterministically broken. The brief says it
"passes locally most of the time"; I could not reproduce a pass of test 2, so I report what I saw.
The remaining problems below are real flakiness risks that I did not need to trigger to explain.

## Problems, ranked by impact

| #   | Problem                                                                                                     | Why it is flaky or misleading                                                                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Test 2 opens `/cart.html` with no login and no cart                                                         | Each test gets a new context, so there is no session and no cart. It redirects to login and times out (observed 3/3). It also means the "serial" design cannot work, because state never carries over between tests. |
| 2   | `describe.configure({ mode: 'serial' })` plus module-level `cartCount`                                      | Hidden coupling. If test 1 fails or is retried, test 2 is skipped or runs with stale data. It blocks parallelism and makes failures hard to attribute. Shared mutable state breaks across workers.                   |
| 3   | `page.waitForTimeout(3000)`                                                                                 | A guess, not a condition. Too slow when the app is fast, too short on a slow CI runner. It wastes 3s per run and still races.                                                                                        |
| 4   | `locator(...).count()` then `expect(number).toBe(1)`                                                        | `count()` returns immediately with no retry. If the badge renders a moment later it reads 0 and fails. A plain number assertion cannot auto-retry. The web-first form is `expect(badge).toHaveText('1')`.            |
| 5   | `click('#checkout', { force: true })`                                                                       | `force` skips actionability checks (visible, enabled, stable, not covered). It can click something a user could not, so real UI defects pass silently.                                                               |
| 6   | Test 2 final assertion `expect(cartCount).toBe(1)` checks the stale variable                                | Nothing is asserted about checkout. The test name says "checkout shows correct price" but it never verifies that checkout started.                                                                                   |
| 7   | Hardcoded `'$29.99'` and `.textContent()` on `.inventory_item_price`                                        | The expected price is not tied to the item that was added. `textContent()` does not wait or retry. With 2+ items in the cart, the locator matches several elements and strict mode throws.                           |
| 8   | Positional XPath `//div[@class="inventory_list"]/div[1]//button`                                            | Breaks when item order or markup changes (sorting changes order). Not accessible-name based, so it is unreadable and brittle.                                                                                        |
| 9   | Credentials and URLs hardcoded, login retyped in the test, `page.fill`/`page.click` instead of page objects | Duplication and drift, secrets in code, no reuse. Login should come from a fixture (`storageState`), URLs from config.                                                                                               |
| 10  | No tags, vague test names, no steps                                                                         | Cannot run a smoke subset. Reports do not say which step failed.                                                                                                                                                     |

## PR review comments (as I would write them to a junior)

> **blocker:** Thanks for picking this up, the intent (add an item, then check the cart) is exactly right.
> Test 2 goes straight to `/cart.html`, but every test starts in a brand-new browser context, so the
> session from test 1 is gone and the site sends us back to the login page. That is why the price locator
> times out. Could we start each test already signed in (a `storageState` fixture does this) and add the
> item inside the test that needs it?

> **blocker:** `mode: 'serial'` with a shared `cartCount` couples the two tests. If the first one fails
> or retries, the second gives a confusing result, and we cannot run them in parallel. Let's make each
> test set up its own state so either can run alone. Then the shared variable can go away.

> **blocker:** Please remove `waitForTimeout(3000)`. It is a guess: it is slow when the page is fast and
> still fails when CI is slow. Playwright already waits for elements, so the next action or a web-first
> assertion is the right wait. Not sure which one? Ask me, happy to pair on it.

> **suggestion:** `locator.count()` does not wait or retry, so this can read 0 just before the badge
> appears. `await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1')` retries until it
> is true and also reads better. The same applies to `textContent()` followed by `expect(price)`: prefer
> `expect(locator).toHaveText(...)`.

> **suggestion:** `{ force: true }` tells Playwright to skip its checks that the button is visible and
> enabled. If the click needed that, there is probably a real problem (overlay, disabled button) that
> we want the test to report. Try removing it, and if it then fails, that is useful information.

> **suggestion:** The expected price `$29.99` is tied to whichever product happens to be first. Read the
> price from the product you add (or use a named product) so the test explains itself.

> **suggestion:** Test 2 ends with `expect(cartCount).toBe(1)`, which re-checks test 1's variable. What
> should "checkout works" mean here? For example, the checkout information page opens. That would make the
> title match the check.

> **suggestion:** Locators like `//div[@class="inventory_list"]/div[1]//button` depend on item order.
> `getByRole('button', { name: 'Add to cart' })` scoped to the product name survives re-ordering and is
> easier to read. Moving locators into a small page object also gives us one place to fix when the UI
> changes.

> **nit:** Credentials and the base URL can live in config/env instead of the spec.

> **nit:** Consider tagging it (`@regression`) and naming tests after the behaviour, e.g.
> "adding an item shows one item in the cart badge", so failures read well in the report.

> **praise:** Good call writing both an "add" and a "price" check, it is the right instinct to cover
> cart content and not only the badge.

## Corrected spec

[`tests/triage/cart.fixed.spec.ts`](../tests/triage/cart.fixed.spec.ts)

- Two independent tests, no serial mode, no shared variable.
- Signed in via the role fixture (`storageState`), so no login steps and no sleeping.
- Badge asserted with `toHaveText('1')`; the cart price is compared to the price read from the item that
  was added; checkout is started with a normal (not forced) click and verified by URL.
- Uses page objects, tags and config like the rest of the suite.
