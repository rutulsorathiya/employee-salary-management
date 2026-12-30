# Architecture

## High-level design

```mermaid
flowchart TD
    HR[HR Manager] -->|HTTP on localhost| WEB[React and TypeScript UI]
    WEB -->|Credentialed CORS| API[Node.js and Express]
    subgraph Backend
      API --> MW[Security and rate limits]
      MW --> HEALTH[Health]
      MW --> PUBLIC[Login]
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

Frontend features own screens, hooks, types and components; shared code contains reusable UI primitives, API configuration and formatting utilities. Keep salary analytics and validation rules authoritative on the backend.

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
      UI->>UI: Invalidate employee, history and analytics queries
    else Conflict or failure
      API->>DB: Roll back transaction
      API-->>UI: Safe error response
    end
```

Conditional update and history insertion must be in the same transaction; checking the version only before an unconditional update is insufficient.

## Module ownership

React runs on localhost:5173. The Express process on localhost:3100 exposes JSON endpoints under /api. Each project has its own lockfile and scripts. Both use shared/contracts.ts for validation. The seed command applies SQL files in a transaction and records applied migrations.

| Owner | Writes | Reads and responsibilities |
| --- | --- | --- |
| Auth | Users and sessions | Resolve the HR actor on every protected request |
| Employees | Profile, status, employee creation | Search, validated filters and stable pagination |
| Salaries | Salary, version, initial and subsequent history | Validate money and return newest revisions first |
| Reference data | Seed only | Countries and departments |
| Analytics | None | Reuse employee filters and calculate per-currency statistics in SQL |

The employee repository uses the same PostgreSQL client and transaction for profile creation and initial history. Profile updates and salary changes share one employee version. The API returns the new version on success. For database constraints and failure paths see [data design](database.md).

React uses Material UI with Emotion for forms, tables, pagination and confirmation dialogs. The [frontend](../apps/web/README.md#frontend-structure) keeps applied filters and directory pagination in the URL. Query hooks include the filter string or history page in their cache keys. Employee lists, details, history and reports share a query key prefix so a successful write invalidates all affected views. The auth context reads the session query and exposes the HR profile and actions to the UI. A conflict preserves the draft while HR reviews the latest record. Never retry a write automatically after a timeout. Refresh the detail and history first.

## Session and security boundary

Express uses [jose](https://github.com/panva/jose) to sign and verify HS256 JWTs. The API checks the signature, token type, issuer, audience, issued-at time, expiration, subject and unique token ID. PostgreSQL retains a digest of the signed token, the HR user reference, CSRF token and expiry. An indexed lookup after JWT verification enforces immediate revocation and checks the current role. The session user must match the signed subject. This design intentionally retains one database lookup per authenticated request. The browser calls the API directly with credentials. A single configured origin is allowed. OPTIONS preflights complete before authentication.

- Accept JSON only for requests with bodies. Require the configured public Origin on every mutation, including login and logout. Reject missing, null or cross-origin values. Reject all other browser origins.
- Use express-rate-limit across the API, including health and allowed CORS preflights. The single local Express process keeps counters in memory. Restarting it resets the limits. Multiple instances would need a shared store.
- Rate-limit authentication by source and account. Return a generic login failure and store only Argon2id password hashes. Issue a fresh JWT with a random token ID on login. Revoke the previous browser session and insert its replacement in one transaction. If insertion fails, the previous session remains valid until its original expiry or logout. Omit credentials, salary information and CSRF values from JWT claims.
- Login returns the JWT in the JSON accessToken field and sets the same value as a cookie. React holds the Bearer token in memory, so scripts running in the page can read it during that session. Keep it out of browser storage and logs. After a reload, the cookie authenticates requests and /auth/me returns only the profile and CSRF token. An explicit Authorization header always takes precedence, even if invalid.
- Local HTTP uses acme_local with HttpOnly, SameSite=Lax and Path=/. The HTTPS configuration switches to a Secure __Host-acme_session cookie. Enforce an eight-hour absolute expiry on the server. Delete the session and expire the cookie on logout.
- Login and health are public. All other routes require HR authorization. Enforce a session-bound synchronizer token via X-CSRF-Token on authenticated mutations. Return it in login and current-user responses. On session loss clear cached employee data and navigate to login.
- Send Cache-Control: no-store on sensitive responses. The API generates a fresh request ID before CORS and rate limiting. Unexpected error logs include this ID, the error name and the code. Exclude query strings, bodies, cookies, tokens and database errors. Local mode uses a demo database owner. Before any deployment, separate migration and restricted runtime credentials.

Security references include the OWASP [session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) guides.

## Trade-offs

| Decision | Chosen approach | Alternative / trade-off |
|---|---|---|
| Backend architecture | Modular monolith | Microservices increase deployment, network and consistency complexity without a current need. |
| Database | PostgreSQL | SQLite is simpler to host locally; PostgreSQL better aligns with role and concurrent relational use. |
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
| AI in product | No chatbot in MVP | AI is required as a development method, not an end-user feature. |
| Import/export | Optional after core workflow | Import helps Excel migration but adds schema mapping, duplicate handling and validation complexity. |

Update this table when actual implementation decisions change. Do not overengineer merely to showcase expertise.
