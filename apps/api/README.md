# Express API

Use Node.js 26 and run `npm ci` once from the [repository root](../../README.md) to install the shared tooling and each project's locked dependencies. This project uses the shared contracts and the root PostgreSQL bootstrap. It can start without the React server or its build output.

From apps/api run

```sh
npm run seed
npm start
```

Check http://localhost:3100/api/health. The root .env holds the database credentials, PORT and APP_ORIGIN. The last setting must match the React origin exactly, including its port. Restart the API after editing it.

Run `npm run typecheck` and `npm run lint` here. Node runs the TypeScript source directly. Run `npm run verify` at the root for database and browser tests.
