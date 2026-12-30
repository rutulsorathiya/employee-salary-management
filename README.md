# ACME Employee Salary Management

A local HR application for maintaining employee profiles, revising annual base pay and comparing compensation across currencies. The demo uses 10,000 synthetic employees and stores data on your computer.

[Watch the local walkthrough](docs/demo.mp4) or follow the steps below.

## Quick start

Extract the supplied source ZIP into a new folder, or use a checkout containing this implementation. Install **Node.js 26.15.1 LTS** with npm. Use a normal user account and a writable, local folder outside OneDrive or other sync services when possible. Run these commands from the folder containing this README and the root package.json.

```sh
npm ci
npm run seed
npm start
```

Open **http://localhost:3100** and sign in with **hr@example.com**. Copy the value after `DEMO_PASSWORD=` from the generated **.env** file at the project root. A link opened as 127.0.0.1 has a different origin, so use localhost as shown. Keep .env private.

- On Windows, use `npm.cmd` in place of `npm` if PowerShell blocks npm.ps1.
- The first install downloads the runtime, packages and PostgreSQL binaries. No database server, Docker account, cloud service or manual SQL commands are needed for the default path.
- `npm run seed` initializes local PostgreSQL, creates the databases, applies the schema and inserts demo data. This command can run again without replacing your edits.
- `npm start` builds React, starts PostgreSQL if necessary, applies pending setup and serves the UI and Express API together. It can also handle first-time setup after `npm ci`. Leave this terminal open.
- Stop with Ctrl+C. Run `npm start` again to reopen. The server listens on loopback. The health endpoint is http://localhost:3100/api/health.

See [local database setup and troubleshooting](docs/local-setup.md) for file locations, alternate ports, an existing PostgreSQL installation and a safe way to start over.

## Try the HR workflow

1. On Dashboard, check the active headcount and the separate INR, USD, GBP and EUR totals. Select INR to see salary bands.
2. Open Employees. Search for `EMP-00001`, then select the employee name. Search also accepts names and email addresses. Select a currency to enable salary ordering and range filters.
3. Choose **Revise salary**, enter a different annual amount in major units and give a reason. The history shows the previous and new amounts, actor and time in UTC.
4. Return to Analytics and select INR to inspect the changed total. An edit from another browser with an older version should prompt a refresh.
5. Create a test employee, edit their job title, then deactivate them. Select Inactive to find the record again. Deactivation retains the salary history.

## Verification

With the app running, open a second terminal at the repository root.

| Command | Purpose |
| --- | --- |
| `npm run check` | Strict TypeScript, Oxlint, Node tests and Vite build |
| `npm run e2e` | Playwright against an isolated database and the built UI |
| `npm run verify` | Start local PostgreSQL if needed, run check and e2e, then release the test process |
| `npm run benchmark` | Measure authenticated list and reporting queries |
| `npm run format` | Format source files with Prettier |

The browser check uses installed Microsoft Edge. For Google Chrome set `$env:BROWSER_CHANNEL='chrome'` in PowerShell or `export BROWSER_CHANNEL=chrome` in a POSIX shell. The browser check creates its own server. It does not change the HR demo data.

## Design and scope

- React, Material UI and TypeScript use feature pages and small reusable components. TanStack Query manages server data. URL parameters preserve listing filters and pagination.
- Express validates incoming payloads with the [same Zod contracts](shared/contracts.ts) used by the UI. Feature repositories own parameterized PostgreSQL queries and transaction boundaries.
- Salary amounts use integer minor units. A profile edit cannot bypass salary history. Version checks protect concurrent updates. Analytics keep monetary groups separate by currency.
- Session cookies, CSRF checks and Argon2id protect the demo workflow. Use synthetic data only. This local setup runs with a database owner account and is unsuitable for real HR records.

| Area | Documentation |
| --- | --- |
| Product | [Requirements](docs/requirements.md) and [acceptance tests](docs/testing-strategy.md) |
| Architecture | [Components and trade-offs](docs/architecture.md) and [database](docs/database.md) |
| API | [Conventions](docs/api-contracts.md) and [OpenAPI](docs/openapi.yaml) |
| Engineering | [AI usage](docs/ai-usage.md), [performance](docs/performance.md) and [contributor guidance](AGENTS.md) |

The [Incubyte role](https://incubyte-incubyte.zohorecruit.in/jobs/Careers/141457000010183838) informed the stack and testing approach. Delivery is local at the candidate's request. A publicly hosted demo remains outside this delivery.
