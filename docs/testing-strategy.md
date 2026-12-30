# Testing strategy

## Current test suite

Run `npm run check:api` for backend type checks and database-free tests. These cover the protected route boundary and request IDs for successful, unauthorized and rate-limited responses. Run `npm run verify` for the complete application.

- Unit tests cover shared validation, frontend form conversion, salary formatting, password verification, JWTs and salary service decisions. [Salary service tests](../tests/salary-service.test.ts) simulate missing employees, stale versions, unchanged salaries and a lost update without a running database.
- HTTP tests run Express on a temporary port. PostgreSQL integration tests create isolated schemas inside salary_test, seed each schema and drop only their own schema on teardown. A missing TEST_DATABASE_URL skips the database suites when calling the test runner directly. Use npm run verify for a complete local check. Session replacement and salary history tests intentionally reject a database write and verify rollback. These two cases produce expected PostgreSQL error codes in the test log.
- Playwright uses installed Edge or Chrome. It verifies HR sign-in, a filtered search, a raise and history, the resulting analytics delta and logout. The narrow-screen flow creates, edits and deactivates an employee.
- The remaining matrix describes test targets. Coverage percentage has not been measured. GitHub Actions runs the checks, tests and production build on pushes and pull requests. The browser workflow runs locally.

## Strategy

Follow Red → Green → Refactor in small feature increments. Write a failing test for a meaningful behavior, implement the smallest correct solution, then refactor while keeping tests passing. Do not add tests solely after generating the entire application.

```mermaid
flowchart LR
    RED[Red: failing behavior test] --> GREEN[Green: minimal correct code]
    GREEN --> REFACTOR[Refactor: improve design]
    REFACTOR --> RED
```

Unit tests should be the majority, supported by focused real-database integration tests and a small set of critical end-to-end journeys. Use deterministic fixtures, injected clocks where necessary, and no uncontrolled external calls or sleeps in unit tests. An illustrative target of 80% coverage of core business logic is useful, but quality of assertions matters more than the percentage.

## Core unit test matrix

| Area | Cases |
|---|---|
| Auth | Valid/invalid login, missing authorization, wrong role where relevant. |
| Employee validation | Required fields, duplicate handling, invalid reference or status, salary field cannot bypass salary workflow. |
| Salary revision | Valid raise/decrease, negative or malformed values, out-of-range amount, unchanged salary, missing reason, stale version, zero previous salary. |
| History | Old/new amounts, correct currency and authenticated actor, initial revision semantics. |
| Analytics | Sum, average, min/max, odd/even median, zero salaries, empty population, currency groups, filters and rounding. |
| Pagination/filtering | Valid defaults, invalid page/limit, stable ordering, empty results, invalid salary range and missing currency. |
| Distribution | Inclusive/exclusive bucket boundaries and total counts matching selected population. |
| Frontend | Form validation, loading/error/empty states, currency formatting, filter reset, successful revision and conflict handling. |

## Integration tests

Use an isolated PostgreSQL test database. Test migrations, foreign keys, unique constraints, salary creation/revision transactions, rollback on failure, concurrent stale-version requests, API auth, filtering and real SQL aggregate correctness. Assert that two simultaneous requests with the same expected version cannot both silently succeed. Verify employee profile updates cannot bypass salary revision rules.

## E2E tests

Critical Playwright journey:

1. Log in as HR.
2. Open Employees and search/filter for a known synthetic employee.
3. Open employee details.
4. Submit a valid salary revision.
5. Confirm current salary, old/new history and actor/reason.
6. Confirm dashboard/analytics for the same currency reflect the change.
7. Log out and verify protected routes are inaccessible.

Additional high-value flows: invalid salary form, create employee and duplicate rejection, empty filters, unauthorized API request. Keep tests independent with resettable fixtures; do not depend on a shared deployed demo state.

## CI and definition of done

For each completed feature: tests pass, lint/type checks pass, build succeeds as appropriate, validation/error handling is covered, code is reviewed, and documentation remains accurate. CI should run install from lockfile, lint, typecheck, unit tests, isolated integration tests and build; run critical E2E tests in a suitable CI environment. Document any checks not yet implemented instead of pretending they passed.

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

Use separate connections and a synchronization barrier for concurrency tests. In CI validate the OpenAPI file, then exercise representative success and error responses against its schemas once routes exist. Use a fresh test database per worker. Record performance independently of pass/fail correctness tests.
