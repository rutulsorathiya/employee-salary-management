# React client

Run `npm ci` once from the [repository root](../../README.md) for shared tooling and both lockfiles. Start the [Express API](../api/README.md) in its own terminal.

From apps/web run

```sh
npm run dev
```

Open http://localhost:5173. The browser makes credentialed requests to http://localhost:3100/api. There is no development proxy. Copy .env.example to .env in this folder to override VITE_API_ORIGIN. Use only the origin without a path or trailing slash. Never copy the API credentials into this file.

Run `npm run build` for type checking and a production build in dist. Stop the development server before running `npm run preview` on the same allowed port.
