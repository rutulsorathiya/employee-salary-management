# React client

Run `npm ci` once from the [repository root](../../README.md) for shared tooling and both lockfiles. Start the [Express API](../api/README.md) in its own terminal.

From apps/web run

```sh
npm run dev
```

Open http://localhost:5173. Axios calls http://localhost:3100/api directly. There is no development proxy. Copy .env.example to .env in this folder to override VITE_API_ORIGIN. Use only the origin without a path or trailing slash. Never copy the API credentials into this file.

Run `npm run lint` here to check the web project using the root ESLint configuration. Run `npm run build` for type checking and a production build in dist. Stop the development server before running `npm run preview` on the same allowed port.

## Frontend structure

Start with [main.tsx](src/main.tsx) for the React providers and [App.tsx](src/App.tsx) for routing. The login page is public. [MainLayout](src/layouts/MainLayout.tsx) checks the signed-in user before rendering the [sidebar](src/layouts/Sidebar.tsx) and child routes. At widths of 1024 pixels or more, the menu button switches between full labels and icons. Smaller screens use a temporary drawer that closes on navigation, Escape or a backdrop click.

| Folder under src | Responsibility |
| --- | --- |
| [pages](src/pages) | Assemble each route from components and hooks. |
| [layouts](src/layouts) | Provide the shared HR workspace and navigation. |
| [components](src/components) | Render forms, filters, tables, charts and salary history. |
| [context](src/context) | Expose the HR profile and sign-in and sign-out actions using the existing session query. |
| [hooks](src/hooks) | Read server data with TanStack Query and keep filter state in the URL. |
| [constants](src/constants) | Define query keys and the common prefix used to refresh employee and reporting data. |
| [services/api](src/services/api) | Send typed requests. The API client handles credentials, CSRF, unauthorized responses and rate limits. |
| [services](src/services) | Configure the query client, invalidate related data after writes and clear private data at logout. |
| [schemas](src/schemas) | Convert form values into validated payloads with the [shared Zod contracts](../../shared/contracts.ts). |
| [types](src/types) | Describe the browser session and the user profile available to components. |
| [utils](src/utils) | Format money, salary changes and validation messages. |
| [styles](src/styles) | Define the Material UI theme and application styles. |

## API requests

[apiClient.ts](src/services/api/apiClient.ts) creates two Axios clients with the same API origin and a 10-second timeout. Use `apiClient` for login and refresh. Use `protectedClient` for all HR operations. Login, refresh and logout enable cross-origin cookies. Service functions return the response data and accept an abort signal for cancellable reads.

[Auth interceptors](src/services/api/authInterceptors.ts) attach the in-memory Bearer token and add the CSRF header on writes. Concurrent 401 responses share one refresh operation. The client retries each request once if the same session is still active. [Error handling](src/services/api/apiError.ts) preserves field messages and rate-limit guidance for the UI.

To trace an employee edit, start at [EmployeeForm](src/components/EmployeeForm.tsx), follow the [form parser](src/schemas/employeeForms.ts) into the [employee service](src/services/api/employeeService.ts), then see how [refreshEmployees](src/services/queryClient.ts) invalidates cached views. Express validates the payload again and enforces version checks.

Run `npm run verify` from the repository root to check the frontend, API, and browser flow together.
