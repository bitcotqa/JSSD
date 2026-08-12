# JSSD Member Hub - Playwright E2E Suite (User Side)

> **User Side module.** This folder covers the member-facing JSSD Member Hub
> portal only. The JSSD Admin Portal has its own, separate Cypress suite at
> the repo root - see the [root README](../README.md) for that side.

End-to-end test automation for the JSSD Member Hub
([jssd-react.bitcotapps.com](https://jssd-react.bitcotapps.com)), a staging
environment for the Jain Society of San Diego member portal. The suite covers
Sign In/Up/Password recovery, Home, Labhs & Donations, Food RSVP,
Volunteering, Member Profile, **Pathshala** (Sunday school registration),
**Bhakti** (Stavan song library), and **Information** (external site link) -
23 spec files, ~250 test cases, all traceable back to the source test-case
spreadsheets by `TC_xx_xxx` ID.

New to this repo? Read this file top to bottom once - it's written so you can
clone, set up, run the suite, and start adding tests without asking anyone
else first.

## Table of contents

- [Project overview](#project-overview)
- [Prerequisites](#prerequisites)
- [Setup and installation](#setup-and-installation)
- [Environment configuration](#environment-configuration)
- [Running tests](#running-tests)
- [Running tests in different browsers](#running-tests-in-different-browsers)
- [Test reports](#test-reports)
- [Project folder structure](#project-folder-structure)
- [Framework architecture](#framework-architecture)
- [Coding standards and best practices](#coding-standards-and-best-practices)
- [Known deviations from the source sheets](#known-deviations-from-the-source-sheets-verified-live)
- [Known gaps and account-state limitations](#known-gaps-and-account-state-limitations)
- [Lessons learned while hardening this suite](#lessons-learned-while-hardening-this-suite-worth-knowing-before-editing-it)
- [Troubleshooting](#troubleshooting)

## Project overview

- **Language/framework:** TypeScript + [Playwright Test](https://playwright.dev/).
- **Pattern:** Page Object Model (POM) - one class per screen/modal under `pages/`, one spec file per test suite under `tests/`.
- **Target:** a real staging deployment, not a mock - there is no local app to start. Every test run makes real network calls to `jssd-react.bitcotapps.com` (or whatever `BASE_URL` you set).
- **Auth model:** a one-time UI login (`tests/auth.setup.ts`) saves a storage state file that every authenticated spec reuses, so the suite doesn't re-log-in per test.
- **Source of truth for scope:** manual test-case spreadsheets. `docs/test-cases/` holds the restructured, automation-ready sheet for Pathsala/Bakthi/Information. Test titles keep the sheets' `TC_xx_xxx` IDs specifically so a reviewer can trace any test back to its original manual case.
- **Philosophy:** where the live app's real behavior differs from what a sheet assumed, the test asserts the *real* behavior and documents the gap with a `test.info().annotations.push({ type: 'deviation', ... })` (or skips with a `blocked-by-account-state` annotation) rather than silently rewriting history or forcing a false assertion. See [Known deviations](#known-deviations-from-the-source-sheets-verified-live).

## Prerequisites

- **Node.js 18 or later** (LTS recommended) and npm. Check with:
  ```bash
  node -v
  npm -v
  ```
- **Git**, to clone the repository.
- Network access to `https://jssd-react.bitcotapps.com` (or your configured staging URL).
- Valid credentials for a standard (non-admin) test account on that environment - ask a team member/lead for the shared QA account if you don't have one (see `.env.example`).
- Windows, macOS, or Linux all work; commands below use POSIX-style paths but the suite is regularly run on Windows too.
- No local dev server, database, or Docker setup is required - this suite only drives a browser against the already-deployed staging site.

## Setup and installation

```bash
# 1. Clone the repository
git clone <repository-url>
cd jssd

# 2. Install dependencies
npm install

# 3. Install the Playwright browser binaries
npx playwright install chromium         # minimum - what CI and the default scripts use
npx playwright install                  # optional - also installs Firefox and WebKit, needed for cross-browser runs

# 4. Create your local environment file
cp .env.example .env
# then open .env and fill in TEST_USER_EMAIL / TEST_USER_PASSWORD (see below)

# 5. Sanity-check the install
npx playwright test --list              # should print ~250 tests with no errors, doesn't need network access
```

If step 5 fails with a module/type error, run `npx tsc --noEmit` to see the
underlying TypeScript error - `--list` compiles every spec file even though
it doesn't execute anything.

## Environment configuration

Configuration is via a `.env` file at the repo root (loaded by
`playwright.config.ts` through `dotenv`), never hardcoded into test files.
Copy `.env.example` to `.env` and fill in:

| Variable | Required? | Purpose |
|---|---|---|
| `BASE_URL` | No (defaults to `https://jssd-react.bitcotapps.com`) | Overrides the target environment, e.g. to point at a different staging slot. |
| `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` | **Yes**, for any authenticated spec (`ts05` onward, including Pathshala/Bhakti/Information) | Standard member account `tests/auth.setup.ts` logs in as. |
| `ADMIN_USER_EMAIL` / `ADMIN_USER_PASSWORD` | No | Only used by the one admin-visibility check in `ts05-home.spec.ts`; that test auto-skips if left blank. |
| `UNREGISTERED_EMAIL` | No | Only used by `TC_02_002` (forgot-password with an email that isn't registered); has a sane built-in default. |
| `TEST_RUN_ID` | No | Optional tag mixed into `runTag()`-generated test data (e.g. Contact Us messages) to make runs distinguishable in the app's own data if needed. |
| `RESET_PASSWORD_CODE` | No | Only needed to un-skip `TS_03` (Reset Password), which requires a real code/link from an actual reset email - not obtainable headlessly. |

`.env` is git-ignored - never commit real credentials. If you rotate the
shared QA account's password, update your local `.env` only; nothing else in
the repo references credentials directly.

## Running tests

```bash
npm test                # everything: setup -> public -> authenticated (Chromium)
npm run test:public     # TS_01-04 only: Sign In, Forgot/Reset Password, Sign Up (no login required)
npm run test:auth       # TS_05-23 only: everything behind login, including Pathshala/Bhakti/Information
```

**Run a single spec file:**

```bash
npx playwright test tests/ts21-pathshala.spec.ts
```

Authenticated spec files still need the `setup` project's storage state to
exist first - either run `npm test` once beforehand, or explicitly include
the dependency:

```bash
npx playwright test --project=setup --project=authenticated tests/ts22-bhakti.spec.ts
```

**Run a single test case, or a subset, by name/ID** (Playwright's `--grep`
matches against the full test title, and every test title includes its sheet
`TC_xx_xxx` ID):

```bash
npx playwright test --grep "TC_PATH_042"
npx playwright test --grep "TC_BHK_0"        # every Bhakti case with a TC_BHK_0xx id
npx playwright test tests/ts23-information.spec.ts --grep "TC_INFO_040"
```

**Other useful modes:**

```bash
npm run test:headed     # same as `npm test` but shows the actual browser window
npm run test:ui         # Playwright's interactive UI mode - step through, time-travel, re-run one test
npx playwright test --debug tests/ts21-pathshala.spec.ts   # Playwright Inspector, step-by-step
```

Full runs take a while - the backend has real cold-start latency and the
suite runs serially by design (`fullyParallel: false`, see
[Framework architecture](#framework-architecture)), so a complete `npm test`
can take 15-35 minutes. Prefer `--grep` or a single spec file while iterating
on one area.

## Running tests in different browsers

The default projects (`public`, `authenticated`, used by `npm test` /
`test:public` / `test:auth`) run on Desktop Chrome. Firefox and WebKit
(Safari engine) variants of the same two suites are also configured in
`playwright.config.ts`:

```bash
npm run test:firefox       # public-firefox + authenticated-firefox
npm run test:webkit        # public-webkit + authenticated-webkit
npm run test:all-browsers  # all three engines, back to back
```

or target one project/browser directly:

```bash
npx playwright test --project=authenticated-firefox tests/ts21-pathshala.spec.ts
```

Cross-browser projects reuse the *same* storage-state file the `setup`
project produces once (it's just serialized cookies/localStorage, not tied to
a browser engine, so there's no need to log in three times). Make sure you've
run `npx playwright install` (not just `install chromium`) at least once
before using Firefox/WebKit, or Playwright will fail fast with a "browser not
installed" error naming the missing engine.

## Test reports

Every run produces an HTML report plus, per failed test, a trace, a
screenshot, and a video (`use: { trace: 'retain-on-failure', screenshot:
'only-on-failure', video: 'retain-on-failure' }` in `playwright.config.ts`).

```bash
npm run report                     # opens the HTML report from the most recent run in your browser
npx playwright show-trace <path-to-trace.zip>   # open one specific trace (path is printed on failure, or under test-results/)
```

The report shows pass/fail/skip per test, the deviation/blocked-by-account-state
annotations described above (visible in each test's details), and lets you
open a failing test's trace with one click for a full step-by-step DOM replay.

## Project folder structure

```
jssd/
├── docs/
│   └── test-cases/            Restructured, automation-ready source spreadsheet for
│                               Pathsala / Bakthi / Information
├── pages/                     Page Object Model - one class per screen/modal
│   ├── HomePage.ts
│   ├── SignInPage.ts
│   ├── PathshalaPage.ts
│   ├── BhaktiPage.ts
│   └── ...                    (one file per screen; see `ls pages/` for the full list)
├── tests/
│   ├── auth.setup.ts          Logs in once, saves playwright/.auth/user.json
│   ├── ts01-signin.spec.ts    Public suites (TS_01-04, no login needed)
│   ├── ts02-forgot-password.spec.ts
│   ├── ts03-reset-password.spec.ts
│   ├── ts04-signup.spec.ts
│   ├── ts05-home.spec.ts      Authenticated suites (TS_05 onward)
│   ├── ...
│   ├── ts21-pathshala.spec.ts
│   ├── ts22-bhakti.spec.ts
│   └── ts23-information.spec.ts
├── utils/
│   ├── testData.ts            Credentials, random-data generators, run tagging
│   └── navigation.ts          Shared multi-step navigation helpers (logout, open-first-event)
├── playwright/.auth/          Generated storage state (git-ignored)
├── playwright-report/         Generated HTML report (git-ignored)
├── test-results/              Generated traces/screenshots/videos per run (git-ignored)
├── .env.example                Template for local environment config
├── playwright.config.ts        Projects, timeouts, reporters, base URL
├── tsconfig.json
└── package.json
```

Naming convention: `tsNN-<area>.spec.ts`, where `NN` is the sheet's suite
number (`TS_01`, `TS_05`, ...). `ts21`/`ts22`/`ts23` are the three newest
suites (Pathshala/Bhakti/Information) and use the restructured sheet's
`TC_PATH_xxx` / `TC_BHK_xxx` / `TC_INFO_xxx` IDs instead of `TC_NN_xxx`, since
that restructured sheet - not the original - is what they automate.

## Framework architecture

**Page Object Model.** Every screen or modal gets one class in `pages/`.
A page object exposes:
- `readonly` `Locator` fields/getters for elements on that screen (defined once in the constructor, or as computed getters/methods for locators that depend on runtime state - see `PathshalaPage.studentNameCombobox(index)` or `BhaktiPage.likeButtonFor(title)`).
- Action methods that encapsulate a multi-step interaction (`goto()`, `selectComboboxOption()`), so a spec file never contains raw `page.locator(...)` calls for the screen a page object already models.

Spec files (`tests/*.spec.ts`) stay thin: instantiate the page object(s) for
the screen(s) under test, call action methods, assert on exposed locators.
Shared multi-step flows that span more than one page object's own methods
(e.g. "open the first event and wait for its Labhs to load") live in
`utils/navigation.ts` instead of being duplicated across every spec that
needs them.

**Playwright projects** (`playwright.config.ts`) model the two access levels
the sheets test against:
- `setup` - runs `auth.setup.ts` once, saves `playwright/.auth/user.json`.
- `public` - `TS_01-04`, no login, run against a fresh (unauthenticated) context.
- `authenticated` - `TS_05` onward, depends on `setup`, every test starts already logged in via `storageState`.
- `public-firefox`/`public-webkit`/`authenticated-firefox`/`authenticated-webkit` - the same two suites on other engines (see [Running tests in different browsers](#running-tests-in-different-browsers)).

Each project's `testMatch` regex is what actually assigns a spec file to a
project - a new file only runs if some project's regex matches its name.
`authenticated`/`authenticated-firefox`/`authenticated-webkit` currently
match `ts(0[5-9]|1[0-9]|2[0-9])-.*\.spec\.ts`; a future `ts30+` file would
need that regex extended (it's already been extended once, from `|20)` to
`|2[0-9])`, to pick up `ts21-23`).

**Serial execution by design.** `fullyParallel: false` - most flows share
seeded member/family/event data on one staging account, so running tests
concurrently risks cross-test interference (one test's state change affecting
another mid-run). `workers` is 1 locally, 2 in CI. If you add a suite that is
provably data-independent, it's still safest to leave this global setting
alone and instead consider a dedicated project rather than flipping the
global flag.

**Resilience over brittleness.** Real staging data (seeded events, family
members, donation totals) changes over time and isn't controlled by this
suite. Tests assert structure/format/relative behavior against whatever the
account currently has wherever the sheet's example was a hardcoded value that
can't be relied on to still be true - see
[Known deviations](#known-deviations-from-the-source-sheets-verified-live)
for concrete examples, and the account-state-detection pattern in
[Known gaps](#known-gaps-and-account-state-limitations) (`TC_PATH_004/005`)
for how a test can support either state on a shared, live-changing account.

## Coding standards and best practices

- **One page object per screen**, one spec file per sheet suite. Don't put raw locators in a spec file for a screen that already has a page object - add the locator/method to the page object instead, even if only one test currently needs it.
- **Locators, in order of preference:** `getByRole` > `getByLabel`/`getByPlaceholder` > `getByText` > CSS/structural fallback. Reach for a structural fallback (`.locator('..')`, `.nth()`, a class-name regex check) only when the app genuinely has no accessible name/role for that element - and say so in a comment, since it usually means an accessibility gap worth flagging separately (see the several examples in [Known deviations](#known-deviations-from-the-source-sheets-verified-live)).
- **Always use auto-waiting assertions**, never a manual poll-and-sleep: `await expect(locator).toBeVisible({ timeout })`, not `locator.isVisible()` followed by a `waitForTimeout`. `.isVisible()` / `.isDisabled()` check the DOM at that exact instant and do **not** honor a `{ timeout }` option - see [Lessons learned](#lessons-learned-while-hardening-this-suite-worth-knowing-before-editing-it) for a real bug this caused.
- **Generous timeouts, not retries-in-a-loop.** The backend has real cold-start latency; the default `expect` timeout is already 20s and many assertions use 30s explicitly for the slowest screens. Prefer bumping a specific assertion's timeout over wrapping it in custom retry logic.
- **`test.info().annotations.push({ type: 'deviation' | 'blocked-by-account-state', description })` before `test.skip()`**, whenever a sheet's assumption doesn't hold or a live account's current state makes a case inapplicable - never silently delete a case or force an assertion to match a wrong assumption. This keeps the sheet's full case count visible in every report even when a case can't run right now.
- **Never hardcode data you might edit twice.** Anything a test *creates or edits* (not just reads) should use `runTag()`/`randomNameSuffix()`/`randomPhoneNumber()` from `utils/testData.ts` - a hardcoded edit value becomes a silent no-op ("No changes to save") on the second run against the same persistent account.
- **Imports are relative** (`../pages/HomePage`, `../utils/testData`), not the `@pages/*`/`@utils/*` path aliases in `tsconfig.json` - follow the existing convention in a given file/folder rather than mixing styles.
- **Comments explain *why*, not *what*.** A locator built on a structural fallback, a re-scoped test, or a timeout bumped from the default should have a one-line comment saying what live behavior forced that choice - see any page object in `pages/` for the pattern. Don't add comments that just restate the code.
- **No secrets in code.** Credentials only ever come from `process.env` via `utils/testData.ts`; `.env` is git-ignored.
- Run `npx tsc --noEmit` before committing - it catches typos in locator chains and page-object method signatures that `--list` alone can miss in some cases.

## Known deviations from the source sheets (verified live)

The sheets describe an idealized/older version of some screens; where the
live app differs, the test asserts the **real** behavior and documents the
gap via a Playwright annotation instead of silently rewriting the sheet:

- **Forgot Password button** reads "Send Reset Link" on the live site, not
  "Send Reset Code" as in the sheet (same action, different copy).
- **Home page stats** (TC_05_009) - the sheet's example values ("Active
  Members - 250+", "Total Donations - $45K+") aren't present on this test
  account; the test asserts number/currency formatting generically instead.
- **Contact Us form** (TC_05_011) has no email field on the live site - only
  First Name, Last Name, Message. The test documents this instead of failing
  blindly on a field that doesn't exist.
- **Sign Up terms checkbox** (TC_04_003/004) - no interactive checkbox was
  found on the live onboarding form, only static disclaimer text. The test
  auto-skips and flags this for the dev team to confirm whether it's expected.
- **Seed/fixture data** across Labhs, Profile, Donations, etc. is dynamic
  (Cypress-generated mock events/labhs, a member named "Recon Aven" /
  `AVEN-00001`, live dollar totals) - not the sheet's hardcoded examples
  ("Dandapani Goavindharajan" / `DAND-00002` / "Morning Donation" / a $150
  highest bid). Every test asserts structure/format/relative behavior against
  whatever the account currently has, not those exact strings.
- **Attendee/volunteer checkboxes** (Food RSVP, Volunteer screens) aren't
  programmatically associated with their label text (no `aria-label`/`for`),
  so page objects use Playwright's layout-based `:near()` selector instead of
  `getByLabel`. Worth flagging to the dev team as an accessibility gap
  independent of this test suite.
- **Pathshala registration's "JSSD Member"/"Registration Notification" fields,
  and every per-student Email/Phone field, are `readonly` and auto-populated**
  by the app (household members, the account's own email, the selected
  family member's stored profile) - the sheet's mandatory/format-validation
  checks for these (TC_PATH_010/011/015) assume they're free-text inputs a
  user can leave blank or mistype. Re-scoped to verify the read-only,
  auto-populated behavior instead - see `ts21-pathshala.spec.ts`.
- **Pathshala's "Register" button is disabled by real-time client
  validation**, not a click-then-read-an-inline-error flow - negative
  mandatory-field tests fill everything else and assert the button stays
  disabled. **Exception, confirmed live:** food/cleaning slot selection is
  *not* included in that validation (the button stays enabled, and a manual
  submission with only one slot set was accepted) despite the sheet assuming
  both are mandatory - flagged as a deviation on TC_PATH_029/034 for the dev
  team to confirm intentional vs. a validation gap.
- **Pathshala student cards are a strict accordion** - adding a new student
  removes the previous card's form fields from the DOM entirely (not just
  hidden) until it's re-expanded. The "⊖"/"+" glyph in a card's header is
  only that expand/collapse toggle; the actual delete control is a separate
  "Remove This Student" button that only renders inside the expanded card.
- **Pathshala has no "success"/"thank you" message after submitting** -
  the sheet's TC_PATH_042 assumed one. The real signal is the form
  re-rendering the student heading as `"Student #N - <name>"` and the chosen
  slot card as `"... (Pending Approval)"`. A manual check while building
  this also found that state does **not survive a page reload** (the form
  resets to blank as if nothing was submitted) - likely a real product bug,
  worth reporting; the test asserts the observable post-click state only,
  not cross-reload persistence.
- **Bhakti (`/bhakti/library`) is a Stavan song library** (browse/search/
  filter/like/playlist/favourite/language-picker) - **not** the "Bhakthi
  Sessions" feature (host-created live sessions, song locking while singing,
  session sharing, multi-participant join) that roughly half of the source
  sheet's cases describe. Confirmed live: no "session"/"sing"/"host"/"lock"
  control or text exists anywhere in the deployed app. Only the real
  Library/Search/Favourites/Playlists feature set is automated in
  `ts22-bhakti.spec.ts`; see its top-of-file comment for the full list of
  sheet IDs this affects and a "not automated" placeholder test documenting
  the gap.
- **Bhakti's stavan-count text is rendered in visual caps via CSS
  `text-transform`, but the actual DOM text is lowercase** (`"51 stavans ·
  sorted by likes"`) - a case-sensitive locator against it silently never
  matches. There's also a brief window where the count shows `"0 stavans"`
  *after* the "Loading Bhakthi..." text disappears but *before* the real
  song data populates - `BhaktiPage.goto()` waits for a real Like button to
  appear as the definitive "data has loaded" signal instead of trusting the
  loading text alone.
- **The Information nav item is a plain `<a target="_blank"
  href="https://jssd.org/">`**, not a same-tab redirect as the sheet
  assumed. That invalidates a few sheet cases outright: TC_INFO_021/022
  (browser Back/Forward returning to the portal) don't apply since the
  portal tab is never left; TC_INFO_016/025/027/028 ("no duplicate tabs from
  rapid clicks") are backwards for a `target="_blank"` link, where opening a
  new tab per click is correct browser behavior, not a bug to guard
  against. See the top-of-file comment in `ts23-information.spec.ts`.

## Known gaps and account-state limitations

- **TS_03 (Reset Password)** - reaching this screen needs the code/link from
  a real reset email. Tests auto-skip unless `RESET_PASSWORD_CODE` is set.
- **TC_05_003 (Admin link visibility)** - only verified the negative case
  (non-admin sees no Admin link). Set `ADMIN_USER_EMAIL`/`ADMIN_USER_PASSWORD`
  and see the note in `ts05-home.spec.ts` for wiring up a second authenticated
  project to verify the positive case.
- **TC_15_003 (donation data isolation between members)** - needs two distinct
  seeded accounts to compare; currently skipped.
- **TS_20 add-member tests (TC_18_003/004/005/006)** - the shared test
  account's family is at the live 10-member cap from pre-existing seed data,
  which means the "Add New Members" form doesn't render at all. These tests
  detect that state and skip with an explanation rather than failing. To
  actually exercise them, use (or free up a slot on) an account under the cap.
- **TC_08_006 (Confirm Food RSVP)** - reproducibly produces no visible
  success/error indication when run against this account's default single
  attendee for this event, most likely because that exact attendee/event
  combination has already been RSVP'd from an earlier run (no visible
  duplicate-submission message is shown either, which is itself worth
  flagging to the dev team as a UX gap). TC_08_001-005 all pass reliably
  against the same flow up to that point. If this test fails for you, it's
  worth confirming manually with a fresh attendee/event combination.
- Several **empty-state cases** (TC_16_006, TC_18_005) need a brand-new
  account with zero history and are skipped against the current seeded
  account.
- **TC_PATH_004/005 (Pathshala events empty vs. has-events state)** - whether
  staging currently has zero or some Pathshala events seeded has flipped at
  least once while building this suite. Both tests detect the account's
  actual current state and skip the branch that doesn't apply, rather than
  assuming one is permanent.
- **Pathshala payment flow (TC_PATH_049-052)** - confirmed live: the
  registration form has no payment step at all despite charging a
  per-student fee. Not automated; a `test.skip()` with a deviation
  annotation documents the finding. Revisit if/when a payment step ships.
- **Pathshala direct-API tests (TC_PATH_007/013/038-041)** - IDOR on the
  family-member selector, server-side bypass of the mandatory checkboxes/
  slots, XSS/SQLi in a free-text field. Genuinely automatable via
  Playwright's `request` fixture, but require reverse-engineering the
  private registration submit endpoint's request shape, which wasn't done
  in this pass. Left as a follow-up.
- **Pathshala concurrency/persistence tests (TC_PATH_030/031/043)** - a
  two-user slot race, a stale-capacity refresh, and an email/DB persistence
  check. Rated Tool-Assisted in the sheet; need a scripted concurrent-
  request harness or inbox tooling, not a plain E2E script.
- **Bhakti "Sessions" feature area (~90 of the sheet's 175 cases)** - Session
  Creation/Listing/Lifecycle, Song Locking, Multi-Participant, Sharing. Does
  not exist in the deployed app at all (see [Known deviations](#known-deviations-from-the-source-sheets-verified-live)
  above). Not automated; needs a product decision (feature ships later vs. the
  sheet gets pruned), tracked via a placeholder test in `ts22-bhakti.spec.ts`.
- **Performance/Compatibility cases across all three modules**
  (TC_PATH_053-055, Bhakti's Performance/Compatibility blocks, Information's
  Cross-Browser/Mobile blocks) - true performance testing (Lighthouse, load
  testing) and device-farm mobile testing are out of scope for this
  Playwright suite. Basic cross-*browser* coverage (not performance) is,
  however, available - see
  [Running tests in different browsers](#running-tests-in-different-browsers).

## Lessons learned while hardening this suite (worth knowing before editing it)

- **`locator.isVisible()` / `.isDisabled()` do NOT poll/wait**, unlike
  `expect(locator).toBeVisible()` - they check the DOM at that instant only,
  `{ timeout }` is not a valid option on them. Using them to check for an
  async-appearing toast or dialog causes false negatives. Always use
  `expect(...).toBeVisible()` (with a generous timeout if the backend is
  slow) for anything that appears after an action, not a raw `isVisible()`
  check.
- **Locators built from exploring the DOM with a different tool's
  accessibility snapshot can show an element with a "name" that Playwright's
  own `getByRole(..., { name })` won't actually match** - some custom
  components (e.g. the Sign Up form's state `<select>`) render visible text
  inside a combobox with no real `aria-label`, so only Playwright's own
  snapshot (or `page.locator(...).ariaSnapshot()` / `codegen`) is a reliable
  source of truth for accessible names.
- **`someLocator.first()` re-evaluates on every action** - if you click it,
  then click `.first()` again expecting the "next" match, you may hit the
  exact same element (now in a different state) or a different one entirely.
  For anything you need to interact with twice (select-then-deselect,
  select N in a row), capture a fixed-position locator once (e.g. `.nth(i)`
  after finding a stable index) instead of re-querying "the first X".
- **A placeholder attribute can be shared by every row in a repeating list**
  (e.g. every family member card's phone input uses the same placeholder) -
  `getByPlaceholder(...)` alone will match all of them. Scope by a stable
  ancestor, or fall back to position, rather than assuming one match.
- **Editing an existing record to a hardcoded value is a no-op on the second
  run** against a persistent account ("No changes to save") - use a fresh
  random value (see `utils/testData.ts`'s `randomPhoneNumber`/
  `randomNameSuffix`) for any test that edits rather than creates.
- **A `readonly` input can still resolve fine to a role/label locator and
  still time out forever on `.fill()`** - Playwright's actionability checks
  correctly refuse to type into it, but the error just says "Test timeout
  exceeded" with no obvious hint that readonly is the reason. If a `.fill()`
  hangs the full test timeout on a field that looks like a normal input in
  the accessibility tree, check `el.readOnly` in the DOM before assuming the
  locator itself is wrong (Pathshala's Member/Notification/Email fields all
  hit this).
- **A brief post-load "0 results" render can hide behind a resolved loading
  indicator.** Waiting for a "Loading..." text to disappear is not the same
  as waiting for the real data to arrive if the count/list updates in a
  *separate* re-render pass after that text clears (Bhakti's stavan count
  briefly reads "0 stavans" after "Loading Bhakthi..." is already gone).
  Wait for a concrete piece of the loaded content itself (e.g. a Like
  button) rather than the absence of a loading state.
- **An icon that looks like a delete control can be a totally different
  toggle.** Pathshala's "⊖" next to "Student #N" just collapses/expands
  that card's accordion (it isn't even a `<button>` - the whole header row
  is a clickable `<div>`, another accessibility gap); the actual "Remove
  This Student" is a separate real button that only exists while the card
  is expanded. Verify what an icon *does* (via a real click, not just its
  glyph) before wiring a locator to it.
- **Radix-style custom checkboxes/selects render a hidden native `<input>`
  alongside the real interactive `button[role="checkbox"|"combobox"]`** -
  the two are kept in sync, but only the `button` fires the framework's own
  change handler reliably when driven via bulk/stale DOM references. This
  didn't affect Playwright locators here (each `getByRole` call re-resolves
  live), but came up while manually reproducing form state outside
  Playwright to verify behavior - worth knowing if you ever debug via
  `page.evaluate`/devtools instead of the page object.

## Troubleshooting

- **A locator can't find its element / times out.** The live app changes
  over time. Run `npm run codegen` to open a live inspector against the site,
  click through the flow yourself, and copy the accurate selector Playwright
  generates, then update the relevant class in `pages/`. Don't guess a fix
  blind - verify against the real DOM first.
- **`.fill()` hangs for the full test timeout on a field that looks normal.**
  Check whether the input is `readonly` (`await el.evaluate(e => e.readOnly)`
  or just inspect it in DevTools) - Playwright silently refuses to type into
  a readonly field and the error message doesn't say why. See
  [Lessons learned](#lessons-learned-while-hardening-this-suite-worth-knowing-before-editing-it).
- **A test that used to pass now fails on a fresh run.** First suspect the
  shared staging account's *data*, not your code - seeded events, family
  member counts, and donation totals are not static (see
  [Known deviations](#known-deviations-from-the-source-sheets-verified-live)
  and [Known gaps](#known-gaps-and-account-state-limitations)). Re-run with
  `--headed` or open the failing test's trace (`npm run report`) to see the
  actual page state at the moment of failure before assuming a real
  regression.
- **All authenticated tests fail immediately with a sign-in-page redirect.**
  The `setup` project's storage state (`playwright/.auth/user.json`) is
  either missing, stale, or the account's session expired. Delete
  `playwright/.auth/user.json` and re-run `npm test` (or
  `npx playwright test --project=setup`) to regenerate it.
- **"browserType.launch: Executable doesn't exist" when running Firefox or
  WebKit projects.** You only installed Chromium. Run `npx playwright install`
  (no browser name) to install all three engines.
- **`npx tsc --noEmit` fails after adding a new page object or spec.** This
  usually means a locator method's return type doesn't match how it's used
  (e.g. forgetting a page object method is `async` and needs `await`), or a
  typo in an imported member name. The compiler error's file/line is
  accurate - fix it there before running the suite; a TypeScript error will
  otherwise surface as a much less obvious runtime failure.
- **A full `npm test` run takes 15-35 minutes and that's expected**, not a
  hang - the backend has real cold-start latency and the suite runs
  serially by design (see [Framework architecture](#framework-architecture)).
  Use `--grep` or target one spec file while iterating.
- **CI-only failures that don't reproduce locally.** `retries` is `1` in CI
  and `0` locally, and `workers` is `2` in CI vs `1` locally
  (`playwright.config.ts`) - a genuinely flaky test may only reveal itself
  under the CI worker count. Reproduce with
  `CI=true npx playwright test <file>` locally if you suspect this.
- **Still stuck?** Open the HTML report (`npm run report`) for the failing
  test's trace, screenshot, and video first - in almost every case so far,
  the actual DOM state in the trace has revealed the real cause faster than
  reasoning about the test code in isolation.
