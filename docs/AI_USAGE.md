# AI usage disclosure

## Tools and what I used them for

- **Claude Code (Anthropic)** as a pair-programmer in my editor: scaffolding the project, drafting page
  objects, fixtures, specs and docs, and writing small throwaway scripts that drove the live apps so I
  could observe real behaviour before writing tests.
- I decided the architecture (lean page objects, typed fixtures, config registry), reviewed every file,
  and ran everything myself. I can explain each file in the repo.

## One example where the AI output was wrong or weak

The AI built the per-worker login (`SessionStore`) in a worker-scoped fixture and assumed the Playwright
config's `testIdAttribute: 'data-test'` would apply to the browser context it creates. It did not. The
first full run failed 4 of 14 tests with `getByTestId('inventory-list')` not found, even though the URL
was correct.

**How I caught it:** the run failed immediately, and the error output showed the URL assertion had passed
(the page was on the inventory) while the test-id locator never matched. The cause is that Playwright applies that option in a test-scoped setup step,
which hasn't run when a worker fixture runs. I moved the attribute into the per-app config and set it
explicitly in the bootstrap.

Smaller examples of the same pattern: its first live probe read `textContent()` without waiting and got
empty lists (the same race I flag in Part 6), and its first TypeScript config used options that TypeScript 6
rejects as deprecated. Typecheck caught both. It also first wrote a CI expression
(`cond && '' || '@smoke'`) that would always pick smoke, because an empty string is falsy in GitHub
expressions; I caught that on review, before the nightly job ever ran.

## One example where it saved real time

Documenting the `problem_user` defects and the Restful-Booker status codes. Instead of clicking through
manually, the AI wrote short Playwright/`fetch` probe scripts that printed what each role and endpoint
actually does (same image on every product, sort does nothing, add-to-cart only works for two items,
Last Name typing into First Name, 405 on unknown ids, 201 on delete, 500 on invalid POST). That gave me
a factual list in minutes.

**How I verified it:** I turned each finding into an assertion of the _correct_ behaviour, marked the
`problem_user` ones `test.fail()`, and checked the failure message of each one is the actual defect and
not a bad locator. For the API I ran the tests against the live service, including
`--repeat-each=5 --workers=4` (155/155 passed).
