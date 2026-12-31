# Testing strategy

## Run the checks

Run these scripts from the repository root after `npm ci`. Use `npm run verify` for the complete bundled setup. The [local runner](../scripts/local.ts) starts PostgreSQL if needed and stops only a cluster it started.

| Command | Scope | Prerequisites |
| --- | --- | --- |
| `npm run check:api` | API type check and selected database-free tests | Installed dependencies |
| `npm test` | Node tests in `tests/*.test.ts` | Running test database for integration cases |
| `npm run check` | Formatting, type checks, lint, Node tests and the web build | Same as `npm test` |
| `npm run e2e` | [Playwright browser journey](../tests/browser.ts) | Running test database and Edge or Chrome |
| `npm run verify` | Bundled database startup, `check` and `e2e` | Edge or Chrome |

For browser selection see [verification](../README.md#verification). If PostgreSQL is managed separately, run `check` and `e2e` directly. A missing `TEST_DATABASE_URL` skips database-dependent Node tests. If a URL is present but the database is offline, those tests fail.

## Test isolation

[The fixture](../tests/fixture.ts) requires a database name ending in `_test`. It creates a random schema, applies the same migrations as the demo, starts Express on a temporary port and cleans up after the test. Browser runs also start a temporary Vite server. Normal tests leave the local HR records untouched.

## Automated coverage

| Area | What the tests exercise |
| --- | --- |
| [Authentication](../tests/auth.test.ts) | Login, refresh, CSRF checks, session replacement, rollback and logout |
| [HTTP security](../tests/cors.test.ts) | Origin checks, [request limits](../tests/rate-limit.test.ts) and [protected routes](../tests/health.test.ts) |
| [Validation](../tests/validation.test.ts) | Zod input rules, [form payloads](../tests/employee-forms.test.ts) and [money formatting](../tests/money.test.ts) |
| [Seed data](../tests/seed.test.ts) | Repeatable setup, preserved edits, inactive profiles, initial salaries and sample revisions |
| [Employees](../tests/employees.test.ts) | Generated primary keys, concurrent inserts, pagination, search, duplicate email and status changes |
| [Salary revisions](../tests/salary.test.ts) | Concurrent edits, history consistency and rollback when the history insert fails |
| [Analytics](../tests/analytics.test.ts) | Workforce totals, recent revisions, monthly revision counts by currency, median calculations, per-currency totals, empty groups and salary band boundaries |

The [pool tests](../tests/postgres.test.ts) simulate an idle connection error and a failed rollback without contacting PostgreSQL. The authentication, employee creation and salary rollback tests deliberately trigger database errors. Check the final test results when reviewing these log messages.

## Browser journey

The desktop flow signs in, checks page titles and navigation, changes active status filters, searches for Aarav A. Adams and verifies his three seeded timeline entries. It adds a revision, checks the updated timeline and INR totals, then signs out. It also exercises access token renewal and retries.

The narrow-screen flow creates a profile, checks duplicate email feedback, verifies the generated employee code and full country name, edits the role and deactivates the employee. It checks status labels and colors and confirms that sign-out returns to login without a toast.

The [full product tour](product-tour.md) is edited separately. To replace [the short desktop recording](demo.mp4), run `npm run e2e` with `RECORD=1` and the test database running. This records the main desktop flow and skips the extra validation and mobile checks. Unset `RECORD` before running the full suite.

## Continuous integration

[GitHub Actions](../.github/workflows/ci.yml) installs locked dependencies on Ubuntu, starts a PostgreSQL 18 service and runs `npm run check` on pushes and pull requests. Browser tests, benchmarks and OpenAPI validation are outside that workflow. Coverage percentage is not measured.

## Acceptance fixtures

These are acceptance targets. See [the test suite](../tests) for automated coverage and [the verification commands](../README.md#verification) to run the checks locally.

| Scenario | Expected result |
| --- | --- |
| Active USD minor amounts 0, 1, 2, 5 and active INR 100 with inactive USD 900 | Headcount 5. USD count 4, total 8, mean 2, median 2 after rounding, minimum 0 and maximum 5. INR remains separate. |
| Initial employee insert followed by failed history insert | Neither row exists after rollback. |
| Two database connections submit different raises at version 4 | One success and one 409. Verify version 5, the winning amount and exactly one new history row. |
| Inject a history constraint failure after a successful conditional update | Previous salary and version survive. No revision becomes visible. |
| Send salary or currency in a profile patch | 400 and no mutation. |
| Send a mutation with the wrong origin or missing CSRF token | 403 and unchanged records. Replaying a logged-out session returns 401. |
| Two rows share a sort key across a page boundary | With unchanged fixtures each employee appears exactly once in ascending ID tie order. |
| Revision changes an amount at a distribution boundary | Counts across bands still equal filtered headcount. The exact boundary belongs to the higher band. |
| Fresh Dashboard and active INR report | Dashboard counts all 5,000 employees in India. The INR report counts 4,950 active employees. |
| Revise an active INR salary from 13,20,000 to 14,52,000 | Active INR total increases by 1,32,000. Headcount stays unchanged. The latest revision appears on Dashboard and the current UTC month gains one event. |
| Fresh seed filtered to USD | All 12 revision months show zero. Starting salaries are excluded. |
