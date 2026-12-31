# Employee Salary Management

A local HR application for maintaining employee profiles, revising annual base pay and comparing compensation within each currency. The demo stores 10,000 synthetic employee profiles locally. It starts with 9,900 active and 100 inactive employees. Select **Inactive** in the Employees status filter to view the inactive profiles.

[![Employee Salary Management product tour featuring the dashboard and salary history](docs/product-tour.jpg)](docs/product-tour.mp4)

**[Watch the full product tour](docs/product-tour.mp4)** · 2 min 41 sec · 1080p · On-screen captions

Explore the workforce dashboard and monthly revision trends. Follow a 10% raise from an employee's salary timeline to the INR report. Then create a profile, edit the job title, deactivate and reactivate the employee, and check the updated headcount on mobile.

[Chapters and transcript](docs/product-tour.md) · [One-page requirements](docs/requirements.pdf) · [Short desktop recording](docs/demo.mp4)

## Quick start

Use the Node.js version pinned in [.nvmrc](.nvmrc) (26.15.1) with npm. Clone the repository into a local folder outside cloud sync. The two projects have separate package manifests, lockfiles, TypeScript configurations and server processes. Keep the repository together for shared validators and local database scripts.

From the repository root, install the tools and both projects, then initialize the demo once.

```sh
npm ci
npm run seed
```

Start each project from the repository root in its own terminal. Keep the API terminal running while using the site.

| Terminal | Command | Address |
| --- | --- | --- |
| 1. Node.js and Express | `npm start` | http://localhost:3100/api/health |
| 2. React and Vite | `npm run web` | http://localhost:5173 |

Alternatively open a terminal in [apps/api](apps/api) and another in [apps/web](apps/web). Run `npm start` in each. Use `npm ci` inside either directory to reinstall only that project's dependencies after initial setup.

Open **http://localhost:5173/login**. Sign in with **hr@example.com** and password **123456** for the local demo. After sign-in, the app opens Dashboard. Use the left sidebar to access Employees and Analytics. On smaller screens, open it with the menu button. Sign out revokes the session and returns you to the login screen. Use localhost consistently for both processes. Stop each terminal with Ctrl+C. On Windows use npm.cmd if PowerShell blocks npm.ps1.

The root .env controls Express and PostgreSQL. The optional apps/web/.env contains only public browser configuration. Express accepts credentialed browser requests from APP_ORIGIN and the client calls VITE_API_ORIGIN directly. The API does not serve HTML.

See [local setup](docs/local-setup.md) for CORS, port changes, database initialization and troubleshooting.

## Repository layout

| Location | What lives here |
| --- | --- |
| [apps/api](apps/api/README.md) | Express server, authentication, middleware and feature modules |
| [apps/api/db](apps/api/db) | PostgreSQL schema, seed data and numbered migrations |
| [apps/web](apps/web/README.md) | React routes, pages, reusable components and API clients |
| [shared/contracts.ts](shared/contracts.ts) | Zod schemas and TypeScript types shared by both projects |
| [scripts](scripts) | Environment setup, bundled PostgreSQL lifecycle and benchmarks |
| [tests](tests) | Node tests, isolated database fixtures and Playwright browser journey |
| [docs](docs) | Setup guide, API reference, design notes, requirements and walkthrough |

The root [package.json](package.json) coordinates installation, verification and development commands. Each app has its own package.json and lockfile. Run commands from the repository root unless a section specifies another directory.

## Choose a screen

| Screen | What to look for | Tour |
| --- | --- | --- |
| Dashboard | Workforce totals, active annual payroll and the five latest salary changes | [00:12](docs/product-tour.md#0012-dashboard) |
| Analytics | Pay ranges, salary bands and headcount by department | [00:26](docs/product-tour.md#0026-salary-analysis) |
| Employees | Search, sort, filter and open an employee profile | [00:45](docs/product-tour.md#0045-employee-directory) |
| Salary history | Revise annual pay and review the timeline | [01:17](docs/product-tour.md#0117-salary-revisions) |
| Analytics after a raise | Check the new total and monthly revision count | [01:38](docs/product-tour.md#0138-pay-analytics) |

## Try the HR workflow

1. On Dashboard, check the 10,000 employees (9,900 active and 100 inactive), country counts and recent salary changes. Annual payroll includes active employees only. Open INR to explore salary bands, department and country comparisons and monthly revisions in Analytics.
2. Open Employees. Search for `EMP-00382` and open **Aarav A. Adams**. His timeline shows the initial salary and two sample revisions, newest first. Search also accepts names and email addresses. Click Employee name to reverse the sort. Select a currency to enable sorting by Annual salary and filtering by salary range.
3. Choose **Revise salary**, enter a different annual amount in major units and give a reason. The timeline shows the reason, previous and new amounts, author and time in UTC. Percentage changes appear when the previous salary was above zero.
4. Return to Analytics and select INR. In the [recorded example](docs/product-tour.md), changing annual pay from INR 13,20,000 to INR 14,52,000 increases the total by INR 1,32,000. The active INR headcount stays at 4,950 and the current month gains one revision. An edit from another browser with an older version should prompt a refresh.
5. Create a test employee. Their employee ID appears automatically after saving. Edit their job title, then deactivate them. Select Inactive to find the record again. Deactivation retains the salary history.

## Verification

For a complete local check, run `npm run verify` from the repository root after installation. It starts the bundled PostgreSQL cluster if needed and uses temporary API and web servers for browser tests. The development servers can stay stopped.

For `npm run check`, `npm test`, `npm run e2e` or `npm run benchmark` individually, first ensure the database in `TEST_DATABASE_URL` is running. With the bundled setup, leave `npm start` running in another terminal. Without a test URL the Node runner skips database tests.

| Command | Purpose |
| --- | --- |
| `npm test` | Run Node tests from `tests/*.test.ts` |
| `npm run check` | Prettier, strict TypeScript, ESLint, Node tests and Vite build |
| `npm run e2e` | Playwright against an isolated database and a temporary Vite server |
| `npm run verify` | Start local PostgreSQL if needed, run check and e2e, then release the test process |
| `npm run benchmark` | Measure authenticated list and reporting queries |
| `npm run lint` | Check all packages with ESLint and fail on warnings |
| `npm run lint:fix` | Apply available ESLint fixes |
| `npm run format:check` | Check formatting without changing files |
| `npm run format` | Format source and configuration with Prettier |
| `npm run lint:staged` | Check formatting and lint rules on staged files |
| `npm run check:api` | Type-check the API and run its database-free tests |

The browser check uses installed Microsoft Edge. For Google Chrome set `$env:BROWSER_CHANNEL='chrome'` in PowerShell or `export BROWSER_CHANNEL=chrome` in a POSIX shell. The browser check creates its own server. It does not change the HR demo data.

## Before committing

Install dependencies with `npm ci` at the repository root. In a Git checkout, the prepare script configures Husky automatically. If you initialized Git after downloading the source, run `npm run prepare` once after `git init`.

[The pre-commit hook](.husky/pre-commit) uses lint-staged to check staged JavaScript and TypeScript with ESLint, including React Hooks rules in the frontend. Prettier checks those files, CSS and JSON. Generated files and dependency lockfiles are excluded. If a commit changes API source, database scripts or shared contracts, Husky also runs `npm run check:api` against the working tree. A failed check stops the commit and leaves your edits available for review.

Keep related declarations together. Use one blank line between import groups, setup, validation, actions and returns. Separate adjacent methods, major JSX sections and CSS rules. ESLint checks statement spacing in both apps and the shared contracts.

To fix a failure, run `npm run lint:fix` and `npm run format` or edit the reported files manually. Review the changes, stage the intended files and commit again. The fix commands work across the project. Use `npm run check` for the full CI checks including types, tests and the build.

## Design and scope

- The [React frontend](apps/web/README.md#frontend-structure) uses Material UI, TypeScript, feature pages and reusable components. TanStack Query manages server data. URL parameters preserve listing filters and pagination.
- The [Express backend](apps/api/README.md#backend-structure) validates incoming payloads with the [same Zod contracts](shared/contracts.ts) used by the UI. Feature repositories own parameterized PostgreSQL queries and transaction boundaries.
- Salary amounts use integer minor units. A profile edit cannot bypass salary history. Version checks protect concurrent updates. Analytics keep monetary groups separate by currency.
- The API signs 15-minute access JWTs with an automatically generated JWT_SECRET. React keeps the login response's access token in memory and uses a seven-day HttpOnly refresh cookie on reload or after a 401. Express checks the JWT, active session and HR role on every protected request and requires CSRF tokens on writes. See [API access and rate limits](docs/api-contracts.md#requests-and-access). Use synthetic data only. This local setup runs with a database owner account and is unsuitable for real HR records.

| Area | Documentation |
| --- | --- |
| Product | [Requirements](docs/requirements.md) and [acceptance tests](docs/testing-strategy.md) |
| Architecture | [Components and trade-offs](docs/architecture.md) and [database](docs/database.md) |
| API | [Conventions](docs/api-contracts.md) and [OpenAPI](docs/openapi.yaml) |
| Engineering | [AI usage](docs/ai-usage.md), [performance](docs/performance.md) and [contributor guidance](AGENTS.md) |
