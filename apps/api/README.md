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

[server.ts](src/server.ts) starts the HTTP listener and closes the PostgreSQL pool on shutdown. [app.ts](src/app.ts) connects repositories to services, mounts the Express routers and sets the order of the middleware. Tests can create the app with an isolated database and a temporary port.

| Location under src | Responsibility |
| --- | --- |
| [routes](src/routes) | Validate inputs with the [shared Zod schemas](../../shared/contracts.ts), read the authenticated actor and return HTTP responses. |
| [middleware](src/middleware) | Apply CORS, security headers, origin checks, rate limits, HR authorization, CSRF checks and error handling. |
| [services](src/services) | Apply rules for session creation, employee edits, salary changes and analytics. Services receive their repositories through factory arguments. |
| [repositories](src/repositories) | Run parameterized SQL, return typed records and bind related writes to a single PostgreSQL transaction. |
| [security](src/security) | Hash and verify passwords, issue and verify JWTs. |
| [database.ts](src/database.ts) | Create the connection pool and handle transaction commit, rollback and connection release. |
| [errors.ts](src/errors.ts) | Define the application error codes and messages safe to show to clients. |

### Trace a salary revision

1. The [HR middleware](src/middleware/requireHR.ts) verifies the request and provides the session for the current actor.
2. The [employee router](src/routes/employeeRoutes.ts) validates the employee ID and revision payload.
3. The [salary service](src/services/salaryService.ts) reads the current employee, checks the version and rejects unchanged pay.
4. The [salary repository](src/repositories/salaryRepository.ts) updates only the expected version. The service records the revision on the same transaction. If either write fails, PostgreSQL rolls back both.
5. The [error handler](src/middleware/errorHandler.ts) maps the failure code to an HTTP response. A concurrent edit returns 409.

### Adding an endpoint

Mount HR routes below the authorization middleware in [app.ts](src/app.ts). Reuse shared validation when the browser submits the same payload. Keep business rules in services and SQL in repositories. The read-only country and department routes call their repository directly because they have no additional business rules.

Run the salary service tests without PostgreSQL from the repository root with `node --test tests/salary-service.test.ts`. Use `npm run verify` for the full integration and browser suite.
