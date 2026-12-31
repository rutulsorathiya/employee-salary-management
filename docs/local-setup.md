# Local database and seed guide

## Default setup from a clean checkout

Use a regular user account, Node.js 26.15.1 and npm. Git is only needed to clone the repository. Keep the project in a writable local directory. Avoid cloud-synced directories for PostgreSQL storage. Use a fresh terminal without existing DATABASE_URL or TEST_DATABASE_URL overrides. Windows x64 is the verified environment.

```sh
npm ci
npm run seed
npm start
```

Clone or download the source and start with `npm ci` in the directory containing package.json and package-lock.json. Do not copy .env.example for this path. The root postinstall runs npm ci separately in apps/api and apps/web. npm installs project dependencies and the PostgreSQL package for the current platform. Normal npm install scripts and optional dependencies must be enabled.

Leave the API running. From the repository root in a second terminal run `npm run web`. Open http://localhost:5173 and use **hr@example.com**. The local demo password is **123456**. Use this account only with synthetic data on your own computer.

## Upgrading an existing installation

Keep the existing database credentials and JWT secret. The local bootstrap expects databases named `salary` and `salary_test` and reads the port from `SALARY_DB_PORT`. If your installation uses different names, back up the databases, stop the app and rename both databases from a connection to the maintenance database before updating the URLs in `.env`. For Compose, keep the existing volume mounted when upgrading. Sign in again after the session cookie name changes.

## What the seed command does

1. [Local bootstrap](../scripts/local-db.ts) sets the local demo HR password to `123456` and generates a random PostgreSQL password and independent JWT signing key in .env on first use. It initializes a UTF-8 PostgreSQL 18 cluster under .data/cluster and listens on 127.0.0.1 port 55439.
2. The bootstrap creates **salary** for the demo and **salary_test** for independent test schemas. Tests require a database name ending in _test.
3. [Migration runner](../apps/api/db/migrate.ts) takes a transaction-scoped advisory lock and records applied filenames in migrations. [001.sql](../apps/api/db/001.sql) creates users, sessions, countries, departments, employees and salary_revisions with constraints and indexes.
4. [seed.sql](../apps/api/db/seed.sql) generates stable codes EMP-00001 through EMP-10000, fictional names, unique example.com addresses and reproducible annual salary amounts. IDs, creation times, secrets and password salts vary. The HR password is stored as an Argon2id hash in PostgreSQL.
5. [002-employee-id.sql](../apps/api/db/002-employee-id.sql) promotes the existing employee codes to primary keys and starts automatic numbering above the seeded and previously assigned numbers. Existing codes and salary history stay intact.
6. [003-inactive-employees.sql](../apps/api/db/003-inactive-employees.sql) marks every 100th demo profile inactive once. It skips previously edited employees. Later setup runs preserve reactivations.
7. [004-salary-history.sql](../apps/api/db/004-salary-history.sql) adds two revisions for Aarav A. Adams (`EMP-00382`) if his demo profile is untouched. A fresh installation shows an initial INR 11,20,928, a merit increase to INR 12,00,000 and a promotion to INR 13,20,000. This gives 10,000 initial entries and two revisions.
8. A failed setup rolls back the schema and seed transaction. Successful files are skipped on later runs. Existing profile edits, salary revisions and the initial HR password survive. Editing DEMO_PASSWORD later does not rotate the saved password.
9. A standalone seed run stops the cluster it started. `npm start` starts it again, checks setup and serves the JSON API. Use Ctrl+C in the terminal to stop the app. Commands that connect to an already-running instance leave it running.

## Verify your installation

After a fresh seed, Dashboard shows 10,000 employees across six departments and four countries. The country chart counts all employees. Select **Inactive** to open the directory with 100 inactive profiles, including EMP-00100.

Select **INR** under Annual payroll. Analytics defaults to active employees, so the report includes 4,950 people while the Dashboard country chart shows 5,000 in India. The demo assigns INR to every employee in India. Check the monthly chart for two seeded revisions to Aarav A. Adams on a fresh installation.

| Country | Currency | Active | Inactive |
| --- | --- | ---: | ---: |
| India | INR | 4,950 | 50 |
| United States | USD | 2,475 | 25 |
| United Kingdom | GBP | 1,485 | 15 |
| Germany | EUR | 990 | 10 |

Search for EMP-00001 and open the record. Its first history entry should read **Initial salary**. Change the salary with a reason, restart the app and verify both entries remain. To check the database directly, connect a SQL client to DATABASE_URL from .env while the app is running.

```sql
SELECT count(*) AS employees, count(DISTINCT employee_code) AS codes,
       count(DISTINCT email) AS emails FROM employees;
SELECT count(*) AS initial_entries FROM salary_revisions WHERE kind = 'INITIAL';
SELECT currency, status, count(*) FROM employees GROUP BY currency, status ORDER BY currency, status;
```

From the repository root, run `npm run verify` with Edge or Chrome installed for full automated checks. See [the README](../README.md) for browser selection. No browser is required for seeding.

## JWT authentication

The root .env contains JWT_SECRET, a 32-byte signing key encoded as 64 hexadecimal characters. Local setup generates it once. Starting an older installation adds the missing key without changing existing credentials. Keep it private and out of the React folder. A blank or malformed key prevents API startup.

For manual setup with an existing PostgreSQL server, run the following command once in a private terminal. Paste the output into JWT_SECRET in the root .env. Never share the output.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Replacing the key and restarting Express invalidates existing access JWTs. A valid refresh session can still obtain a new JWT. Sign out to revoke the current session.

## React and Express configuration

| File | Setting | Default |
| --- | --- | --- |
| .env | HOST | 127.0.0.1 |
| .env | SALARY_DB_PORT | 55439 |
| .env | DATABASE_URL | Generated for the salary database |
| .env | TEST_DATABASE_URL | Generated for salary_test |
| .env | PORT | 3100 |
| .env | APP_ORIGIN | http://localhost:5173 |
| apps/web/.env | VITE_API_ORIGIN | http://localhost:3100 |

The default frontend needs no environment file. To override, copy apps/web/.env.example to apps/web/.env. Never place database credentials or login secrets there. Vite embeds public settings at build time. Restart the affected processes after changing ports. Use exact origins without trailing slashes or /api.

Express allows credentialed GET, POST and PATCH from the React origin. Preflights run before session checks. Login, refresh and logout require an allowed origin. Bearer-authenticated writes also need the session's CSRF token. React uses a Secure, HttpOnly refresh cookie on reload and after a 401. Use localhost for local HTTP and HTTPS on other hosts. Sign in again after upgrading from the previous JWT cookie format. Use the same hostname for both processes so SameSite cookies remain usable.

## Troubleshooting

**Dashboard shows "Unknown route" after an update.** The API started by `npm start` loads routes at startup. Stop the API with Ctrl+C and run `npm start` again from the repository root. For an external PostgreSQL installation use `npm run serve`. Reload Dashboard. If the error persists, check that `VITE_API_ORIGIN` points to the correct API and that both apps use the same checkout. Restart Vite after changing browser environment variables. No database reset is needed.

- **Refresh before submitting on page reload** - restart the API after backend changes. Run `npm start` from the repository root, then reload React. A session from the earlier cookie format requires a fresh sign-in. Only the initial seed reads the demo password to create the account. Later starts preserve the stored password.

- **PowerShell prevents npm scripts** — use npm.cmd, for example `npm.cmd run seed`.
- **Port 3100 is busy** — after seeding, update PORT in .env and set VITE_API_ORIGIN in apps/web/.env to the API URL with that port.
- **Port 5173 is busy** - change APP_ORIGIN in .env to http://localhost:5174 and run `npm start -- --port 5174` inside apps/web.
- **Port 55439 is busy** — before first setup set `$env:SALARY_DB_PORT='55440'` in PowerShell or `export SALARY_DB_PORT=55440` in a POSIX shell. The generated .env remembers this port for later commands. Shell variables take precedence over .env.
- **Cannot connect after restarting** — use `npm start`, not the standalone server command, and confirm you are in the repository root. On Windows inspect .data/postgres.log. Never delete PostgreSQL lock files while a server might still be running.
- **Missing password or mismatched .env** — keep .env and .data together. Restore the original .env from a private backup. To obtain a new independent demo, stop the old app and make a fresh checkout in a new directory. The new checkout generates its own database password and signing key. Do not copy .data, .env or node_modules between computers.
- **Missing native binary** — check platform support and npm settings, then run npm ci again with the app stopped. When the bundled binaries are unavailable use the existing PostgreSQL path below.

## Optional local PostgreSQL or Docker Compose

Skip this section for the default setup. Use a separate checkout. Create a dedicated empty UTF-8 database called salary and a separate salary_test database with permission to create schemas. Avoid shared or production databases. Copy .env.example to .env, fill in the PostgreSQL password and set DATABASE_URL and TEST_DATABASE_URL. Use URL-encoded database credentials. Keep `DEMO_PASSWORD=123456` for the local demo or set a custom password of at least 12 characters before the initial seed.

For the included Compose configuration, put a long random alphanumeric POSTGRES_PASSWORD in .env and use the same password in both URLs. Uncomment POSTGRES_PASSWORD and change both database URL ports from 55439 to 5434. Docker creates salary. Create salary_test once after the first startup.

```sh
docker compose up -d --wait
docker compose exec postgres createdb -U postgres salary_test
```

For either external option, set JWT_SECRET as described above. Run these commands from the repository root to bypass the bundled cluster.

```sh
npm ci
npm run setup
npm run serve
```

Run `npm run web` in another terminal. For external PostgreSQL, use `npm run check` and `npm run e2e` with the separate test database running. The `verify`, `seed` and `start` commands use the bundled cluster. Stop both processes with Ctrl+C. If using Compose, `docker compose down` stops the service and keeps the named data volume. The Compose path has not been exercised on the Windows development machine.

## Hosted demo with Neon and Vercel

Use a separate Neon database with synthetic records only. Keep the local `.env` unchanged. For initial setup, create an ignored `.env.neon` in the repository root with a direct Neon `DATABASE_URL` and a unique `DEMO_PASSWORD` of at least 12 characters. In a terminal without exported database or password overrides, run `node --env-file=.env.neon apps/api/db/setup.ts` using Node 26. This applies migrations once. It does not reset the password of an existing account.

Deploy the repository root as one Vercel project using Node 26.x. The [Vercel configuration](../vercel.json) builds both apps and serves the React bundle alongside the [Express entry point](../api/index.mjs). Set these variables in the production environment only.

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon pooled URL for the seeded database, with TLS enabled |
| `JWT_SECRET` | Independent, randomly generated 32-byte secret encoded as 64 hexadecimal characters |
| `APP_ORIGIN` | Optional exact HTTPS origin for a custom domain. Defaults to the Vercel production domain. |

Keep credentials out of Git and browser variables. The frontend calls `/api` on its own origin. The deployed function uses the hosted database directly and never runs local setup. Check `/api/health`, then sign in and refresh `/dashboard`. Use a separate database and secrets for previews. In-memory rate limits apply per function instance.
