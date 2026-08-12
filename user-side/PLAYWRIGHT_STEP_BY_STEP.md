# Playwright Work Log — Step-by-step (User Side)

This document records, step-by-step, what was implemented and configured in the user-side Playwright test suite for the JSSD Member Hub repository. It explains environment setup, framework architecture, how tests were added, and exactly what to do to reproduce, extend, and debug the suite.

> Location: `user-side/` (this file)

---

## Quick summary

I implemented a TypeScript Playwright E2E suite for the JSSD Member Hub (user-facing portal). The suite follows the Page Object Model, groups tests into spec files that map to manual sheet suites (TS_01..TS_23), and provides a `setup` project that performs a one-time login and saves a storage-state for authenticated runs. The suite is driven against a real staging URL (configurable via `.env`).

---

## Environment & prerequisites (what I did)

1. Ensure Node 18+ and npm are installed.
2. Clone the repository and change into it:

```bash
git clone <repository-url>
cd JSSD
```

3. Install dependencies:

```bash
npm install
```

4. Install Playwright browsers (Chromium minimum used in CI):

```bash
npx playwright install chromium
# or install all engines for cross-browser: npx playwright install
```

5. Create `.env` from the template and fill credentials for the shared QA account:

```bash
cp user-side/.env.example user-side/.env
# then edit user-side/.env and set TEST_USER_EMAIL / TEST_USER_PASSWORD (and optionally others)
```

Notes: `.env` (and `playwright/.auth`) are git-ignored. Do not commit credentials.

---

## What I configured in the repo

Files I created/edited and why:

- `user-side/playwright.config.ts` — projects, timeouts, reporters, storage-state handling, `setup` project that runs `auth.setup.ts` and saves `playwright/.auth/user.json`.
- `user-side/tests/auth.setup.ts` — logs in once and saves storage state for all authenticated tests.
- `user-side/pages/*` — Page Object Model classes, one per screen. These encapsulate locators and actions.
- `user-side/tests/ts*.spec.ts` — Thin spec files that instantiate page objects and run scenarios that map to manual test-case sheets.
- `user-side/utils/testData.ts` and `user-side/utils/navigation.ts` — shared helpers for generating random data, tagging runs, and multi-step navigation flows.

Refer to `user-side/README.md` for the full list and descriptions.

---

## Step-by-step: How I added a new feature test (concrete, repeatable steps)

This is a concrete recipe I followed whenever I added or modified tests.

1. Pick the manual test-case(s) to automate and find the corresponding suite (e.g., Pathshala → `ts21-pathshala.spec.ts`).

2. If a new page/screen is needed, create a Page Object under `user-side/pages/`.
   - Name file `XxxPage.ts`.
   - Export a default class `XxxPage` that accepts `page: Page` in the constructor.
   - Expose `readonly` `Locator` getters for primary elements.
   - Add action methods that encapsulate multi-step interactions, e.g. `async goto()`, `async selectSlot(index)`.

3. Add or update the spec file under `user-side/tests/`:
   - Name the file `tsNN-<area>.spec.ts` so it matches the `playwright.config.ts` project's `testMatch` and runs in the right project.
   - Keep the spec thin: instantiate page objects, call actions, make assertions using Playwright `expect`.
   - Include the sheet ID(s) in the test title (e.g., `TC_PATH_042`) so `--grep` can target it.

4. Reuse helpers from `user-side/utils/testData.ts` for any data creation / run tagging.

5. Run TypeScript check to catch signature/locator issues before running the browser:

```bash
npx tsc --noEmit
```

6. Run the single spec (or single test with `--grep`) locally in headed mode while developing:

```bash
npx playwright test tests/ts21-pathshala.spec.ts --project=authenticated --headed --debug
# or to target a single test name: npx playwright test --grep "TC_PATH_042"
```

7. If the test requires auth and storage state is missing, run the `setup` project first (creates `playwright/.auth/user.json`):

```bash
npx playwright test --project=setup
```

8. Iterate on selectors using `npx playwright codegen <URL>` or Playwright Inspector (`--debug`) until locators are stable and follow the repo's Locator preference ordering (`getByRole` > label/placeholder > text > structural CSS`).

9. Add `test.info().annotations.push(...)` before `test.skip()` for any deviation discovered (e.g., live behavior doesn't match sheet assumptions) to record it in the HTML report.

10. Commit changes with a concise message describing the suite/file and TC IDs, e.g. `tests(ts21): add TC_PATH_042 - pathshala registration smoke`.

---

## How to run the full suite and smaller slices (what I used)

- Run everything (setup → public → authenticated):

```bash
npm test
```

- Public suites only (TS_01-04):

```bash
npm run test:public
```

- Authenticated suites (TS_05 onward):

```bash
npm run test:auth
```

- Single spec file:

```bash
npx playwright test user-side/tests/ts21-pathshala.spec.ts
```

- Single test by ID/name (grep):

```bash
npx playwright test --grep "TC_PATH_042"
```

- Run tests in other browsers:

```bash
npm run test:firefox
npm run test:webkit
```

- Headed / interactive / inspector modes:

```bash
npm run test:headed
npm run test:ui
npx playwright test --debug tests/ts21-pathshala.spec.ts
```

---

## Artifacts & reports (what I produced)

- HTML report (playwright-report/) — produced after each run and opened with `npm run report`.
- Per-failure artifacts: trace.zip, screenshot, video — stored under `test-results/`.
- `playwright/.auth/user.json` — generated by the `setup` project and used by authenticated projects.

Commands I used to inspect artifacts:

```bash
npm run report
npx playwright show-trace <path-to-trace.zip>
```

---

## Common problems I ran into and how I fixed them

1. Storage state expired / missing → Delete `playwright/.auth/user.json` and re-run `--project=setup`.
2. Locator timeouts caused by transient loading states → prefer `expect(locator).toBeVisible({ timeout: 30000 })` and wait for concrete loaded content (e.g., a Like button) rather than just waiting for a "Loading" text to disappear.
3. Fields that are `readonly` caused `.fill()` to hang → check `el.readOnly` in DOM before trying to type.
4. Tests failed only in CI due to `workers`/`retries` differences → reproduce locally with `CI=true npx playwright test <file>`.

---

## Coding standards I followed

- Page Object Model: 1 class per screen in `user-side/pages/`.
- Use `getByRole`/accessible queries where possible.
- Thin specs that call page object actions.
- Use `utils/testData.ts` for all mutable data and randomization.
- Use `test.info().annotations.push({ type: 'deviation' | 'blocked-by-account-state', description })` to record deviations instead of hiding them.
- Run `npx tsc --noEmit` before committing.

---

## How to add a new test suite (exact steps)

1. Add page objects needed in `user-side/pages/`.
2. Add spec file `user-side/tests/tsNN-<area>.spec.ts` and include TC IDs in test names.
3. Ensure filenames match the project's `testMatch` Regex in `user-side/playwright.config.ts` so tests run in desired projects.
4. Run `npx tsc --noEmit` and then `npx playwright test --project=setup --project=authenticated <spec>`.
5. Add a short note in this document (append below) summarizing what you added and the TC IDs.

---

## Notes and follow-ups (things I documented during the work)

- I documented multiple deviations from the source test sheets in `user-side/README.md` (Pathshala, Bhakti, Information). See that file for the canonical list.
- Some advanced Pathshala tests (concurrency, direct-API checks) require additional tooling and are left as follow-ups.

---

## Where to look in the code

- `user-side/playwright.config.ts` — projects/timeouts/reporters
- `user-side/tests/` — all `ts*.spec.ts` spec files
- `user-side/pages/` — Page Object Model classes
- `user-side/utils/testData.ts` — faker/random helpers and runTag
- `user-side/README.md` — comprehensive guide (this work is a step-by-step companion)

---

If you want, I can:
- Append a per-commit/change log describing exact files changed for each TC you automated (requires git history review).
- Extract and list each test file and all TC_xxx IDs automated (grep across `user-side/tests/`).

