# Employee Salary Management

[![Verify](https://github.com/rutulsorathiya/employee-salary-management/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rutulsorathiya/employee-salary-management/actions/workflows/ci.yml)

**[Open the live demo](https://employee-salary-management-gilt.vercel.app)** ? [Run locally](#quick-start)

The hosted demo and fresh local installations use the [same demo credentials](#4-sign-in-and-verify). The hosted database is shared and editable by all demo users. Use synthetic data only.

An HR application for maintaining employee profiles, revising annual base pay and comparing compensation within each currency. The demo stores 10,000 synthetic employee profiles locally. It starts with 9,900 active and 100 inactive employees. Select **Inactive** in the Employees status filter to view the inactive profiles.

[![Employee Salary Management product tour featuring the dashboard and salary history](docs/product-tour.jpg)](docs/product-tour.mp4)

**[Watch the full product tour](docs/product-tour.mp4)** · 2 min 41 sec · 1080p · On-screen captions

Explore the workforce dashboard and monthly revision trends. Follow a 10% raise from an employee's salary timeline to the INR report. Then create a profile, edit the job title, deactivate and reactivate the employee, and check the updated headcount on mobile.

[Chapters and transcript](docs/product-tour.md) · [One-page requirements](docs/requirements.pdf) · [Short desktop recording](docs/demo.mp4)

## Quick start

The demo runs locally. You need **Git**, **Node.js 26.15.1** (see [.nvmrc](.nvmrc)) and **npm** (10.9.2 was used for the local setup check). Windows x64 is the verified platform. Use a regular user account and a writable folder outside cloud sync. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

The lockfiles pin React 19.3.1, Material UI 9.6.0, Express 5.3.0 and TypeScript 6.0.3. The default setup includes PostgreSQL 18. You do not need Docker, a separate database installation or a manually created `.env`.

### 1. Clone and install

Use a GitHub account with access to the private repository. If you already have the source, open the folder containing the root `package.json` and start at `node --version`.

```sh
git clone https://github.com/rutulsorathiya/employee-salary-management.git
cd employee-salary-management
node --version
npm version --json
```

Check that `node --version` reports `v26.15.1` and that the JSON output lists `"node": "26.15.1"`. If they differ, open a fresh terminal after switching versions so npm uses the same Node installation. If you use nvm, run `nvm install 26.15.1` and `nvm use 26.15.1` before installing dependencies. Then run the installation command once at the root.

```sh
npm ci
```

Keep npm install scripts and optional dependencies enabled. The root install also installs the API and web projects.

### 2. Create the database and seed the demo

From the repository root, run the following command in a shell without existing `DATABASE_URL` or `TEST_DATABASE_URL` overrides.

```sh
npm run seed
```

On first run, the [local setup script](scripts/local-db.ts) generates `.env` with local credentials and a JWT signing key. It initializes PostgreSQL on `127.0.0.1:55439`, creates `salary` and `salary_test`, and applies the [schema, migrations and seed data](apps/api/db) to `salary`.

A fresh demo contains 10,000 employees, six departments, four countries and two example salary revisions. Repeating the command preserves edits and skips applied migrations. Keep `.env` and `.data` together and private. The seed command exits when setup finishes.

### 3. Start both servers

Run each command in a separate terminal from the **repository root**. Keep both running.

| Terminal | Command | Check |
| --- | --- | --- |
| 1. Express API and local PostgreSQL | `npm start` | [API health](http://localhost:3100/api/health) |
| 2. React and Vite | `npm run web` | [HR sign-in](http://localhost:5173/login) |

### 4. Sign in and verify

Open **http://localhost:5173/login** with the local demo account.

| Email | Password |
| --- | --- |
| `hr@example.com` | `123456` |

Dashboard should show **9,900 active** and **100 inactive** employees on a fresh seed. Open **Employees**, search for `EMP-00382` and select **Aarav A. Adams** to see his salary timeline. See the [guided walkthrough](#try-the-hr-workflow) for a sample raise.

Stop each server with Ctrl+C. On later visits, repeat step 3. After pulling API changes, restart the API. Use `localhost` consistently for the browser and API.

For port conflicts, CORS settings, existing PostgreSQL installations or Docker Compose, see the [local setup and troubleshooting guide](docs/local-setup.md).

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

## Production builds

Open [GitHub Actions](https://github.com/rutulsorathiya/employee-salary-management/actions/workflows/ci.yml) and select a successful **Verify** run for the commit you want to review. The **check** job shows both build steps and a health check against the compiled API. Signed-in collaborators can download the outputs under **Artifacts** while GitHub retains them.

| Artifact | Build from repository root | Output |
| --- | --- | --- |
| `salary-api` | `npm run build:api` | `apps/api/dist/` contains the compiled Express server and shared contracts |
| `salary-web` | `npm run build:web` | `apps/web/dist/` contains the static React application |

After `npm ci`, run `npm run build` to produce both outputs locally. Downloaded builds contain neither credentials nor database records. The API needs installed dependencies, a running PostgreSQL database and the [local configuration](docs/local-setup.md). For a first evaluation, follow [Quick start](#quick-start).

## Verification

For a complete local check, run `npm run verify` from the repository root after installation. It starts the bundled PostgreSQL cluster if needed and uses temporary API and web servers for browser tests. The development servers can stay stopped.

For `npm run check`, `npm test`, `npm run e2e` or `npm run benchmark` individually, first ensure the database in `TEST_DATABASE_URL` is running. With the bundled setup, leave `npm start` running in another terminal. Without a test URL the Node runner skips database tests.

| Command | Purpose |
| --- | --- |
| `npm test` | Run Node tests from `tests/*.test.ts` |
| `npm run check` | Prettier, strict TypeScript, ESLint, Node tests and both production builds |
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
