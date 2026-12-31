# Architecture

## High-level design

```mermaid
flowchart TD
    HR[HR Manager] -->|HTTP on localhost| WEB[React and TypeScript UI]
    WEB -->|Credentialed CORS| API[Node.js and Express]
    subgraph Backend
      API --> MW[Security and rate limits]
      MW --> HEALTH[Health]
      MW --> PUBLIC[Login and refresh]
      PUBLIC --> AUTH[Auth service]
      MW --> HRGUARD[HR authorization and CSRF]
      HRGUARD --> AUTH
      HRGUARD --> ROUTES[Protected routes]
      ROUTES --> SVC[Employee, salary and analytics services]
      ROUTES --> REF[Reference data]
      AUTH --> DAL[PostgreSQL repositories]
      SVC --> DAL
      REF --> DAL
    end
    DAL --> DB[(PostgreSQL)]
```

The [Express application](../apps/api/README.md#backend-structure) groups files by feature. [Central route registration](../apps/api/src/config/application.config.ts) wires repositories, services and controllers together in one process. Each feature route registers controller methods directly. Routes with request input run validation middleware first. It parses the shared Zod contracts and stores the result in `res.locals.input` for that request. Services implement business rules and raise typed failures. Middleware maps failure codes to HTTP status codes. Repositories own parameterized SQL and provide transaction-scoped operations. Country and department reads go directly from the reference controller to the reference repository.

The [web client](../apps/web/README.md#frontend-structure) groups pages, components, hooks, contexts and API services by responsibility. Both apps import [shared contracts](../shared/contracts.ts). Express revalidates input and computes analytics on the server.

## Salary revision flow

```mermaid
sequenceDiagram
    actor HR
    participant UI as React UI
    participant API as Express Salary API
    participant DB as PostgreSQL
    HR->>UI: Enter new salary and reason
    UI->>API: PATCH salary with expected version
    API->>API: Authenticate, authorize, validate
    API->>DB: Begin transaction
    API->>DB: Read current salary and version
    API->>DB: Conditionally update using expected version
    alt Version matches and change is valid
      API->>DB: Insert salary revision
      API->>DB: Commit transaction
      API-->>UI: Updated salary and version
      UI->>UI: Invalidate employee, history, dashboard and analytics queries
    else Conflict or failure
      API->>DB: Roll back transaction
      API-->>UI: Safe error response
    end
```

Conditional update and history insertion must be in the same transaction; checking the version only before an unconditional update is insufficient.

## PostgreSQL connection handling

The [pool and transaction helper](../apps/api/src/db-connections/postgres.connection.ts) uses node-postgres directly. Repositories bind parameters to SQL, including version-checked updates and reporting queries. Numbered migrations manage schema changes. An additional entity mapping layer would duplicate the existing contracts for these operations.

The pool reports idle connection failures by error code. Each transaction uses one checked-out connection. If rollback fails, the helper discards the connection and propagates the original failure to the caller.

## Module ownership

React runs on localhost:5173. The Express process on localhost:3100 exposes JSON endpoints under /api. Each project has its own lockfile and scripts. Both use shared/contracts.ts for validation. The seed command applies SQL files in a transaction and records applied migrations.

| Owner | Writes | Reads and responsibilities |
| --- | --- | --- |
| Auth | Sessions | Resolve the HR actor on every protected request |
| Employees | Profile, status, starting salary and initial history | Search, validated filters and stable pagination |
| Salaries | Revised salary, version and revision history | Validate money and return newest revisions first |
| Reference data | Seed only | Countries and departments |
| Analytics | None | Reuse employee filters and calculate per-currency statistics in SQL |

The employee repository uses the same PostgreSQL client and transaction for profile creation and initial history. Profile updates and salary changes share one employee version. The API returns the new version on success. For database constraints and failure paths see [data design](database.md).

React uses Material UI with Emotion for forms, tables, pagination and the salary dialog. Activating or deactivating an employee uses browser confirmation. The [frontend](../apps/web/README.md#frontend-structure) keeps applied filters and directory pagination in the URL. Query hooks include the filter string or history page in their cache keys. Employee lists, details, history and reports share a query key prefix so a successful write invalidates all affected views. The auth context reads the session query and exposes the HR profile and actions to the UI. A stale salary update shows a refresh action. Never retry a write automatically after a timeout. Refresh the detail and history first.

## Session and security boundary

Express uses [jose](https://github.com/panva/jose) to sign and verify HS256 JWTs. The API checks the signature, token type, issuer, audience, issued-at time, expiration, subject and unique token ID. PostgreSQL retains the refresh token digest referenced by the signed `sid` claim, the HR user reference, CSRF token and expiry. An indexed lookup after JWT verification enforces immediate revocation and checks the current role. The session user must match the signed subject. This design intentionally retains one database lookup per authenticated request. Axios sends cookies on login, refresh and logout. Other protected calls use the in-memory access token. A single configured origin is allowed. OPTIONS preflights complete before authentication.

- Accept JSON only for requests with bodies. Require the configured public Origin on every mutation, including login, refresh and logout. Reject missing, null or cross-origin values. Reject all other browser origins.
- Use express-rate-limit across the API, including health and allowed CORS preflights. The single local Express process keeps counters in memory. Restarting it resets the limits. Multiple instances would need a shared store.
- Rate-limit authentication by source and account. Return a generic login failure and store only Argon2id password hashes. Issue a fresh JWT with a random token ID on login. Revoke the previous browser session and insert its replacement in one transaction. If insertion fails, the previous session remains valid until its original expiry or logout. Omit credentials, salary information and CSRF values from JWT claims.
- React stores the 15-minute access JWT in memory and sends it as a Bearer token. On reload it calls `POST /api/auth/refresh`. Concurrent 401 responses share one refresh request. Each original request can retry once within the same session.
- Login sets a random 32-byte refresh token in the `__Host-salary_refresh` cookie with Secure, HttpOnly, SameSite=Strict and Path=/. Its seven-day lifetime is fixed. Refresh reuses that cookie and checks the current HR role. Logout deletes the session and expires the cookie.
- Login and health are public. Refresh requires the cookie and the configured Origin. All other endpoints require HR Bearer authentication. Writes also require the session CSRF token in `X-CSRF-Token`. On session loss clear cached employee data and navigate to login.
- Send Cache-Control: no-store on sensitive responses. The API generates a fresh request ID before CORS and rate limiting. Unexpected error logs include this ID, the error name and the code. Exclude query strings, bodies, cookies, tokens and database errors. Local mode uses a demo database owner. Before any deployment, separate migration and restricted runtime credentials.

Security references include the OWASP [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) guides.

## Trade-offs

| Decision | Chosen approach | Alternative / trade-off |
|---|---|---|
| Backend architecture | Modular monolith | Microservices increase deployment, network and consistency complexity without a current need. |
| Database | PostgreSQL | PostgreSQL supports concurrent updates, transactional history and exact numeric aggregation. The local setup starts a dedicated database process. |
| Salary storage | Current salary plus revision table | Deriving current salary entirely from events avoids duplication but complicates reads; atomic writes protect consistency here. |
| Money | Integer minor units and exact aggregate arithmetic | Floating-point is simpler but risks rounding errors; BigInt/decimal needs explicit serialization. |
| Currency | Separate currency groups | FX conversion enables global reporting but needs policy, rates and dates. |
| History | Append-only revisions and actor metadata | Overwriting salary is simpler but loses auditability. |
| Employee lifecycle | Deactivate, preserve history | Hard delete is simpler but loses historical information; formal retention policies are outside scope. |
| Concurrency | Optimistic version check | Pessimistic locking may be viable but introduces locking concerns; low expected edit contention favors optimistic concurrency. |
| Pagination | Offset + stable order | Cursor pagination may scale better at very large volumes; 10,000 records do not justify it initially. |
| Analytics | SQL aggregation on demand | Precomputed summaries/caching add invalidation complexity; measure first. |
| State | TanStack Query and local React state | Redux unnecessary for primarily server-driven data. |
| Deployment | Separate local React and Express servers | Independent startup requires an exact CORS origin and credentialed requests. |
| Import/export | Outside the current scope | Spreadsheet import would require schema mapping, duplicate handling and validation. |

## Dashboard and Analytics data flow

[Dashboard](../apps/web/src/pages/DashboardPage.tsx) requests one unfiltered snapshot from `GET /api/analytics/dashboard`. A single SQL statement reads workforce counts, active payroll and the latest five revisions together. This avoids calculating medians and salary bands for the overview.

[Analytics](../apps/web/src/pages/AnalyticsPage.tsx) passes URL filters to the [reporting client](../apps/web/src/services/api/analyticsService.ts). Summary, country, department and revision reports run in parallel. Selecting a currency adds the distribution request. These requests can see different committed data if an edit happens between them.

Both views use the [employee query key prefix](../apps/web/src/constants/queryKeys.ts). Saving an employee or revision invalidates both views. See [report definitions](api-contracts.md#workforce-and-salary-reports).
