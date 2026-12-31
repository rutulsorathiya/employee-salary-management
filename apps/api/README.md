# Express API

Use Node.js 26 and run `npm ci` once from the [repository root](../../README.md) to install the shared tooling and each project's locked dependencies. This project uses the shared contracts and the root PostgreSQL bootstrap. It can start without the React server or its build output.

From apps/api run

```sh
npm run seed
npm start
```

Check http://localhost:3100/api/health. The root .env holds the database credentials, PORT and APP_ORIGIN. The last setting must match the React origin exactly, including its port. Restart the API after editing it.

Run `npm run typecheck` and `npm run lint` here. The API uses the root ESLint configuration. Node runs the TypeScript source directly. Run `npm run verify` at the root for database and browser tests.

## Backend structure

| Location | Purpose |
| --- | --- |
| [db](db) | Schema, seed SQL, migration runner and setup entry point |
| [src/config](src/config) | Construct feature dependencies and mount routes |
| [src/components](src/components) | Routes, controllers, validators, services and repositories grouped by feature |
| [src/db-connections](src/db-connections) | PostgreSQL pool, transaction helper and consistent count and page queries |
| [src/middleware](src/middleware) | Request IDs, CORS, rate limits, request validation and error responses |
| [src/security](src/security) | JWT signing and verification, password hashing and verification |

`npm start` and `npm run seed` in this folder invoke the root [local runner](../../scripts/local.ts). The runner reads the root environment and starts the bundled database when needed. For an already managed PostgreSQL server, use the [separate setup instructions](../../docs/local-setup.md#optional-local-postgresql-or-docker-compose).

[main.ts](src/main.ts) opens the HTTP listener and closes the PostgreSQL pool on shutdown. [app.ts](src/app.ts) creates an Express application without starting a server. The API uses TypeScript with native Node.js module loading.

[Application configuration](src/config/application.config.ts) connects each repository to its service, mounts the public routes and applies a single HR authorization boundary before mounting the protected features. Tests can supply a separate pool, browser origin, signing key and rate limit.

| Feature | Entry point | Responsibility |
| --- | --- | --- |
| Authentication | [auth.route.ts](src/components/auth/auth.route.ts) | Issue credentials, restore the HR profile and revoke sessions. |
| Employees | [employee.route.ts](src/components/employee/employee.route.ts) | List and filter employees, create profiles with initial salary history and make versioned edits. |
| Salaries | [salary.route.ts](src/components/salary/salary.route.ts) | Page through newest-first history and record salary revisions. |
| Analytics | [analytics.route.ts](src/components/analytics/analytics.route.ts) | Serve the workforce dashboard, filtered pay metrics, salary bands and monthly revision counts. |
| Reference data | [reference.route.ts](src/components/reference/reference.route.ts) | Read countries and departments. The [reference controller](src/components/reference/reference.controller.ts) calls the repository directly. |

### Trace a salary revision

1. [Security middleware](src/middleware/security.middleware.ts) assigns a server-generated request ID, handles CORS and applies the request limit. [HR middleware](src/components/auth/auth.middleware.ts) checks the signed token, active session, HR role and CSRF token.
2. The [salary route](src/components/salary/salary.route.ts) registers `validate(salaryValidator.revise)` before `controller.revise`. [Validation middleware](src/middleware/validation.middleware.ts) parses the request using the [salary validators](src/components/salary/salary.validator.ts) and [shared contracts](../../shared/contracts.ts).
3. The [controller](src/components/salary/salary.controller.ts) reads the parsed parameters and body from `res.locals.input` and takes the actor from the authenticated session. The [service](src/components/salary/salary.service.ts) checks the employee, expected version and proposed pay.
4. The [repository](src/components/salary/salary.repository.ts) binds the read, conditional update and history insert to one [PostgreSQL transaction](src/db-connections/postgres.connection.ts). A competing edit returns 409. A failed history insert rolls back the salary update.
5. [Error middleware](src/middleware/error.middleware.ts) maps application failures to HTTP responses. Unexpected failures log the request ID, error name and code. Match the ID with the response header `X-Request-Id`.

### Adding a feature

Keep related files in `src/components/<feature>`. Use the suffixes `.route.ts`, `.controller.ts`, `.validator.ts`, `.service.ts` and `.repository.ts` where the feature needs those responsibilities. Use shared Zod rules for fields submitted by React. Route registration belongs in [application.config.ts](src/config/application.config.ts). Add protected endpoints below the HR guard.

API TypeScript uses single quotes, semicolons, two spaces and a 120-column Prettier setting. ESLint checks type-only imports and variable shadowing. From the root run `npm run check:api` for the API type check and tests that run without PostgreSQL. Run `npm run verify` for the full integration and browser suite.

## Compiled API

Run `npm run build` from `apps/api` to compile the server and shared contracts. TypeScript preserves their relative directories under `dist` and rewrites TypeScript imports to JavaScript. With an initialized PostgreSQL database running and the root `.env` configured, run `npm run start:built`. This command starts the compiled server on the configured port. It does not start PostgreSQL or apply migrations. Use `npm start` for the bundled database workflow.
