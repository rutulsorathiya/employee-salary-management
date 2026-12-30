# ACME Employee Salary Management

ACME's HR team manages salaries for 10,000 employees across several countries in spreadsheets. This project aims to give HR one place to find an employee, revise their annual base salary, review the history and understand pay within each currency.

**Phase 1 · Product framing.** This repository contains the product requirements and proposed engineering plan. The next step is to review the architecture, data model and API contracts. Implementation, verification and deployment are pending.

Start with the [one-page requirements](docs/requirements.md). Contributors should read the [project instructions](AGENTS.md) before working on a phase.

## 1. Assessment brief

The assessment calls for a working React application, a relational database, exactly 10,000 seeded employees, deterministic tests, a deployed demo and a video walkthrough. Incremental commits and supporting documents should show how decisions evolved and how AI contributed. The tools, features and performance targets below are proposals for meeting those goals.

## 2. Product requirements

The [requirements document](docs/requirements.md) defines the MVP, assumptions, acceptance criteria and exclusions. The following sections describe the proposed behavior in more detail.

## 3. Functional specification

### 3.1 Feature priorities

| Priority | Features |
|---|---|
| P0 — MVP | HR authentication, dashboard, employee listing, search/filter/sort/pagination, employee details, create/edit employee, active/inactive status, salary revision and history, country/department/currency analytics, deterministic seed, tests, deployment and demo. |
| P1 — Optional | CSV export; CSV import with validation, duplicate detection and clear row-level error reporting. |
| P2 — Nice to have | Dark mode and additional presentation refinements. |
| Excluded | Payroll, tax, payslips, attendance, leave, employee portal, approval workflows, future scheduling, live currency conversion, AI chatbot and unnecessary distributed architecture. |

Do not start P1/P2 features until the P0 workflow is usable and tested.

### 3.2 Authentication

- HR manager signs in with email and password.
- All employee, salary and analytics APIs require authenticated HR access.
- UI handles invalid credentials, expired sessions and logout.
- Store password hashes only. Never expose credentials, salary records or tokens in logs.
- Use synthetic demo records and a separate demo account for reviewers.

### 3.3 Employee management

| Capability | Expected behavior |
|---|---|
| List employees | Paginated results; 25 rows by default; allow 10, 25 or 50 rows. |
| Search | Name, employee ID or email; case-insensitive; debounce on the UI. |
| Filters | Country, department, currency, status, and salary range when a currency is selected. |
| Sort | Name, employee ID and supported fields; salary sorting only within a comparable currency group. |
| Create | Validate employee identity, reference data, salary and currency; create initial salary history atomically. |
| Edit | Update profile information; do not bypass the dedicated salary-revision workflow. |
| View | Show employee details, current salary and revision history. |
| Deactivate | Preserve employee and salary history; exclude inactive records from default active-workforce analytics. |

Define a stable ordering (e.g. chosen sort field plus employee ID) so repeated page requests are deterministic. Reset page to 1 when filters change.

### 3.4 Salary management

A revision records the old amount, new amount, currency, reason, timestamp and HR actor. The current salary and revision history must be changed in one database transaction.

Proposed business rules:

- Salary is a non-negative annual base amount represented in integer minor units. Zero is allowed as an explicitly documented assumption; reject negative, malformed or out-of-range amounts.
- A reason is required for each revision; do not create a revision for an unchanged salary.
- Changes take effect immediately; there is no scheduled or backdated revision feature.
- Currency cannot be changed through a normal salary revision.
- Use optimistic concurrency with a version number to prevent lost updates. A stale request returns HTTP 409 and the UI offers a refresh.
- Initial salary is recorded as an initial history entry with no previous amount. Avoid inventing past salary revisions for seeded employees unless explicitly generating synthetic history.
- Historical entries are append-only through application APIs; no direct history edits or deletions.
- Calculate percentage change as `(new - previous) / previous * 100` when previous salary is positive; display N/A for zero or missing previous amount.

### 3.5 Dashboard and analytics

The HR manager should be able to answer:

- How many active employees does ACME have? How many employees work in each country or department?
- What is the annual base salary commitment by currency and country?
- What are the average, median, minimum and maximum salaries for a chosen population?
- Which departments have higher or lower average salaries within the same currency?
- How are salaries distributed within a selected currency?

| Metric | Definition |
|---|---|
| Headcount | Count of employees matching filters; active by default. |
| Total salary | Sum of annual base salary amounts within one currency, not actual payroll cash flow. |
| Average | Total salary / matching employee count within a currency. |
| Median | Middle sorted salary, or mean of the two middle amounts for an even-sized group. |
| Minimum / maximum | Lowest and highest salary in a currency group. |
| Department comparison | Headcount and compensation metrics grouped by department and currency. |
| Country comparison | Headcount and compensation metrics grouped by country and currency. |
| Distribution | Counts in documented, non-overlapping salary bands for a selected currency. |

Empty results: headcount and total are zero; average, median, minimum and maximum are null/N/A. No division by zero or misleading chart values. Define consistent rounding for fractional minor units in averages and medians; retain full precision during calculations, then round for display according to the documented currency policy.

### 3.6 Multi-currency rules

Example currencies for the seeded dataset:

| Country | Currency | Example annual salary |
|---|---|---:|
| India | INR | ₹15,00,000 |
| United States | USD | $100,000 |
| United Kingdom | GBP | £70,000 |
| Germany | EUR | €80,000 |

Do not sum these salaries into a single global monetary total or compare their raw numeric values. Global headcount is valid; global salary totals must be displayed as separate currency groups. If HR wants salary ranking or numeric range filtering, require a currency selection. Grouping by country alone is insufficient if a country contains employees with different currencies.

Automatic exchange rates are intentionally excluded. FX conversion would require a reporting currency, source, effective dates, rounding and a policy for historical versus current rates. This may be introduced later as a distinct requirement.

## 4. Technology stack

All choices below are proposed defaults. Prefer a smaller coherent stack over adding a library merely to demonstrate it. Pin compatible versions when initializing the repository, and commit the lockfile.

| Layer | Proposed technology |
|---|---|
| Frontend | React + TypeScript, Vite |
| Component library | Material UI |
| Routing | React Router |
| Server state | TanStack Query |
| Forms | React Hook Form |
| Frontend validation | Zod |
| Charts | Recharts |
| Backend | Node.js + NestJS + TypeScript |
| Database | PostgreSQL |
| ORM / migrations | Prisma |
| API | REST, JSON, Swagger/OpenAPI |
| Authentication | JWT-based short-lived session in secure HttpOnly cookie (or simpler server-side session if chosen and documented); protect mutating requests against CSRF when using cookies. |
| Backend unit/integration | Jest, Supertest |
| Frontend unit/component | Vitest, React Testing Library |
| End-to-end | Playwright |
| Code quality | ESLint, Prettier, strict TypeScript |
| Local infrastructure | Docker Compose |
| CI | GitHub Actions |
| AI tools | Codex, ChatGPT or another agentic coding assistant |

**Why PostgreSQL?** Relational constraints, atomic transactions, flexible filtering and native aggregate capabilities match the problem; it is also relevant to the applied role. SQLite is permitted by the assessment and is a simpler fallback if deployment constraints justify it.

**Why NestJS?** Feature modules, dependency injection, validation, guard-based authorization and testability provide a maintainable structure without requiring microservices.

**Why TanStack Query instead of Redux?** Most shared state is server data. Query caching, invalidation and loading/error handling solve the actual problem; ordinary local state is enough for other UI interactions.

## 5. Architecture

### 5.1 High-level design

```mermaid
flowchart TD
    HR[HR Manager] -->|HTTPS| WEB[React and TypeScript UI]
    WEB -->|REST API| API[NestJS Modular Monolith]
    subgraph Backend
      API --> AUTH[Auth module]
      API --> EMP[Employee module]
      API --> SAL[Salary module]
      API --> ANA[Analytics module]
      API --> REF[Reference data module]
      AUTH --> DAL[Prisma data access]
      EMP --> DAL
      SAL --> DAL
      ANA --> DAL
      REF --> DAL
    end
    DAL --> DB[(PostgreSQL)]
```

Use a single backend deployment organized by business capability. Controllers handle HTTP input and response mapping; services enforce business rules and orchestrate operations; Prisma performs data access. Introduce focused repository abstractions only when they improve testing or isolate complex queries. Avoid excessive generic CRUD abstractions.

Frontend features own screens, hooks, types and components; shared code contains reusable UI primitives, API configuration and formatting utilities. Keep salary analytics and validation rules authoritative on the backend.

### 5.2 Salary revision flow

```mermaid
sequenceDiagram
    actor HR
    participant UI as React UI
    participant API as NestJS Salary API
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

## 6. Database design

### 6.1 Entity relationships

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : contains
    COUNTRIES ||--o{ EMPLOYEES : locates
    EMPLOYEES ||--o{ SALARY_REVISIONS : has
    USERS o|--o{ SALARY_REVISIONS : records

    DEPARTMENTS {
      uuid id PK
      string name UK
    }
    COUNTRIES {
      uuid id PK
      string code UK
      string name
    }
    EMPLOYEES {
      uuid id PK
      string employee_code UK
      string name
      string email UK
      string job_title
      uuid department_id FK
      uuid country_id FK
      bigint salary_minor
      string currency
      string status
      int version
      datetime created_at
      datetime updated_at
    }
    SALARY_REVISIONS {
      uuid id PK
      uuid employee_id FK
      uuid changed_by FK
      bigint previous_salary_minor
      bigint new_salary_minor
      string currency
      string reason
      string kind
      datetime created_at
    }
    USERS {
      uuid id PK
      string name
      string email UK
      string password_hash
      string role
      datetime created_at
    }
```

`changed_by` may be null for a synthetic seed/system initial entry, but must identify the authenticated HR actor for interactive changes. `previous_salary_minor` is nullable for initial entries. Define these nullability rules in migrations and service validation.

### 6.2 Integrity and monetary representation

- Unique employee code and normalized email; unique country code and department name.
- Foreign keys for department, country, employee and HR actor; protect historical records from cascading deletion.
- Non-negative salary constraint, valid supported currency and status values, positive version number.
- Use PostgreSQL `BIGINT` for integer minor units; a 32-bit integer may overflow for annual salary amounts. For INR, ₹15,00,000 is stored as `150000000` paise.
- Do not use JavaScript floating-point arithmetic for monetary calculations. Use BigInt or decimal arithmetic as appropriate, including exact decimal aggregate results.
- Serialize large monetary values to JSON as strings; avoid passing raw JavaScript BigInt to JSON serialization. Parse validated decimal strings and format by ISO currency. Define the maximum supported salary explicitly before implementation.
- Use UTC timestamps and format dates in the UI. Document the display timezone.
- Use SQL transactions for employee creation with initial salary history and for subsequent salary revisions.

### 6.3 Index candidates

| Index | Purpose |
|---|---|
| Unique employee code and normalized email | Lookup and duplicate prevention. |
| Employee status / country / department | Common active-workforce filters; choose composite ordering using actual query plans. |
| Employee currency and salary | Currency-scoped range and sort queries. |
| Salary revisions employee ID + timestamp + ID | Stable chronological history lookup. |
| Name search | Case-insensitive substring search may not benefit from a normal B-tree; add trigram index only if measurements justify it. |

Indexes are candidates, not evidence of optimization. Inspect real queries with PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` before adding unnecessary indexes.

### 6.4 Seed strategy

- Exactly 10,000 synthetic employees; no real personal or salary data.
- Fixed pseudorandom seed; stable employee codes, unique emails and reproducible data distributions.
- Suggested mix: India 5,000; United States 2,500; United Kingdom 1,500; Germany 1,000. This distribution is illustrative, not required by the assessment.
- Include Engineering, Product, Finance, HR and Operations, with several job titles and plausible local-currency salary ranges.
- Create reference data, demo HR user and initial history. Include a documented mix of active/inactive employees if useful for testing; verify total employee count remains 10,000.
- Batch inserts in a safe, repeatable seed process. Never silently wipe an existing production database; document explicit development reset behavior.
- Verify row counts, uniqueness, referential integrity and reproducibility. Keep unit test fixtures small and separate from the 10,000-record dataset.

## 7. API contracts

Base path: `/api`. JSON responses. Require authentication except for login and an optional non-sensitive health endpoint. Exact schemas will be finalized in OpenAPI before implementation.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Authenticate HR user. |
| GET | `/api/auth/me` | Current authenticated user. |
| POST | `/api/auth/logout` | End session. |
| GET | `/api/employees` | Paginated employee list with filters. |
| GET | `/api/employees/:id` | Employee details. |
| POST | `/api/employees` | Create employee and initial salary history. |
| PATCH | `/api/employees/:id` | Update employee profile/status, not salary. |
| PATCH | `/api/employees/:id/salary` | Transactional salary revision. |
| GET | `/api/employees/:id/salary-history` | Salary history, stable newest-first order; paginate if needed. |
| GET | `/api/departments` | Reference departments. |
| GET | `/api/countries` | Reference countries. |
| GET | `/api/analytics/summary` | Headcount and per-currency salary summaries. |
| GET | `/api/analytics/departments` | Department and currency metrics. |
| GET | `/api/analytics/countries` | Country and currency metrics. |
| GET | `/api/analytics/distribution` | Distribution for selected currency. |
| GET | `/api/health` | Optional health endpoint without sensitive details. |

### 7.1 Employee listing

```http
GET /api/employees?page=1&limit=25&country=IN&departmentId=<uuid>&currency=INR&status=ACTIVE&search=rahul&sortBy=name&sortOrder=asc
```

Supported query parameters: `page`, `limit`, `search`, `country`, `departmentId`, `currency`, `status`, `minSalaryMinor`, `maxSalaryMinor`, `sortBy`, `sortOrder`. Salary ranges and salary sorting require `currency`. Validate positive integer page and allowed page sizes; allowlist sort fields and directions.

Example response (illustrative data; actual results contain up to the requested limit):

```json
{
  "data": [
    {
      "id": "example-id",
      "employeeCode": "EMP-0001",
      "name": "Rahul Patel",
      "department": "Engineering",
      "country": "IN",
      "salaryMinor": "150000000",
      "currency": "INR",
      "status": "ACTIVE",
      "version": 1
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 25,
    "total": 1,
    "totalPages": 1
  }
}
```

### 7.2 Salary revision

```http
PATCH /api/employees/:id/salary
Content-Type: application/json
```

```json
{
  "newSalaryMinor": "180000000",
  "reason": "Annual performance review",
  "expectedVersion": 1
}
```

The server derives the previous amount, currency, authenticated actor and timestamp. Return the updated employee salary/version and revision identifier. Never trust an actor or previous salary supplied by the client.

### 7.3 Analytics summary

```http
GET /api/analytics/summary?country=IN&currency=INR&status=ACTIVE
```

```json
{
  "headcount": 2,
  "salaryByCurrency": [
    {
      "currency": "INR",
      "headcount": 2,
      "totalMinor": "330000000",
      "averageMinor": "165000000",
      "medianMinor": "165000000",
      "minMinor": "150000000",
      "maxMinor": "180000000"
    }
  ]
}
```

Example uses two synthetic employees. A global query returns separate salary groups by currency, never a mixed monetary total. Use the same filter semantics across list and analytics wherever applicable. Distribution requests require a currency and return explicit band boundaries and counts.

### 7.4 Errors

Use a consistent safe response format, for example:

```json
{
  "code": "SALARY_VERSION_CONFLICT",
  "message": "The employee record has changed. Refresh and try again."
}
```

- 400: invalid input or invalid filter combination.
- 401: unauthenticated or invalid session.
- 403: unauthorized role.
- 404: employee not found.
- 409: duplicate employee or stale version.
- 429: rate limit exceeded.
- 500: unexpected failure; do not reveal stack traces or database internals.

## 8. Frontend design

### Routes and navigation

| Route | Screen |
|---|---|
| `/login` | HR login. |
| `/dashboard` | Salary overview, metrics, and charts. |
| `/employees` | Searchable, sortable, filterable employee table. |
| `/employees/new` | Employee creation form. |
| `/employees/:id` | Profile, current salary and revision history. |
| `/employees/:id/edit` | Profile edit form. |
| `/analytics` | Detailed country, department and distribution analytics. |

Use a sidebar or simple navigation with Dashboard, Employees and Analytics. Provide responsive layout, clear loading/empty/error states, keyboard-accessible forms, labels, confirmation for deactivation, clear currency display and understandable validation messages.

### Dashboard concept

- Top filters: country, currency, department, status.
- Cards: global headcount (clearly labeled), filtered headcount, annual salary commitment, average, median, min/max; monetary cards must show currency and scope.
- Charts: department comparison, country headcount and salary distribution. Do not place raw values in different currencies on a common monetary axis.
- Use separate currency summary cards or require currency selection for a monetary comparison.

### Employee details concept

Show identity, job title, country, department, status, current salary, latest increment when calculable and a chronological revision timeline. The revision dialog contains new amount and reason, with clear currency and annual-salary context. Show stale-update conflicts and allow refresh without silently losing edits.

### Frontend implementation principles

- Feature-based components, hooks and API services; avoid oversized components.
- Use TanStack Query for requests, pagination and invalidation after successful mutations.
- Debounce search; retain useful previous page data without displaying misleading totals.
- React Hook Form and Zod for user-facing validation; backend remains authoritative.
- Prefer accessible reusable Material UI elements over creating a full design system.
- Route-based lazy loading if useful; no unnecessary Redux or global state.

## 9. Project structure

Proposed monorepo layout, not a claim that these files already exist:

```text
employee-salary-management/
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── employees/
│   │   │   ├── salaries/
│   │   │   ├── analytics/
│   │   │   ├── reference-data/
│   │   │   ├── common/
│   │   │   └── prisma/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   └── test/
│   └── web/
│       └── src/
│           ├── features/
│           │   ├── auth/
│           │   ├── employees/
│           │   ├── salaries/
│           │   ├── dashboard/
│           │   └── analytics/
│           ├── components/
│           ├── hooks/
│           ├── services/
│           └── utils/
├── docs/
│   ├── requirements.md
│   ├── architecture.md
│   ├── development-plan.md
│   ├── api-contracts.md
│   ├── testing-strategy.md
│   ├── trade-offs.md
│   ├── performance.md
│   └── ai-usage.md
├── e2e/
├── .github/workflows/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── AGENTS.md
├── package.json
└── README.md
```

Keep one repository with a workspace package manager of choice. Follow [AGENTS.md](AGENTS.md) for the development workflow. Separate docs can be extracted progressively; keep one source of truth and link related artifacts instead of maintaining conflicting duplicate specifications.

## 10. Performance and security

### 10.1 Performance

| Concern | Proposed solution |
|---|---|
| Loading 10,000 rows into browser | Server-side pagination and selected response fields. |
| Repeated search requests | Debounced search and request caching. |
| Slow filters and sorts | Measure query plans, then choose targeted indexes. |
| Heavy analytics | SQL aggregation in PostgreSQL; exact numeric arithmetic. |
| Median calculation | Use an exact, tested SQL approach or sorted values within a bounded group; avoid silently introducing floating-point results. |
| Repeated UI requests | TanStack Query caching and targeted invalidation. |
| Stale updates | Optimistic version checking and atomic transactions. |
| Large seed | Batch inserts and deterministic data generation. |
| Frontend bundle | Lazy routes if beneficial; measure before optimizing. |

Offset pagination is sufficient for 10,000 records with stable ordering and reasonable query plans. Cursor pagination, Redis, RabbitMQ, WebSockets, microservices and Kubernetes are unnecessary unless later evidence demonstrates a need.

Proposed target: representative employee-list and analytics API p95 response times under 500 ms in a documented test environment with 10,000 employees. This is a target, **not a measured result or employer requirement**. Record machine/environment, dataset, query scenarios, sample count, concurrency, cold/warm conditions, p50/p95 and any observed bottlenecks in `docs/performance.md`. Prioritize correctness before optimization.

### 10.2 Security and privacy

- Enforce server-side HR authentication and authorization on all sensitive routes, not only frontend route guards.
- Hash passwords using a suitable password-hashing algorithm and configuration; never store plaintext credentials.
- Use HTTPS, secure HttpOnly cookies with appropriate SameSite settings, CSRF defense where applicable, bounded session lifetime and safe logout behavior. Document whether logout invalidates the server-side session or only clears a short-lived token.
- If using separate web/API origins, allowlist exact CORS origins and configure credentials intentionally; same-origin hosting simplifies security.
- Validate all external input, use parameterized queries, enforce database constraints and limit request sizes/page sizes.
- Rate-limit login attempts and sensitive endpoints as appropriate.
- Avoid sensitive logging, stack traces, secrets in repository and personal data in demo/test fixtures.
- Use environment variables for secrets; commit only `.env.example` with placeholders.
- Provide a dedicated synthetic demo account, ideally share credentials through the submission email rather than committing a reusable password. Do not claim production-grade security or compliance without verification.

## 11. Testing and TDD

### 11.1 Strategy

Follow Red → Green → Refactor in small feature increments. Write a failing test for a meaningful behavior, implement the smallest correct solution, then refactor while keeping tests passing. Do not add tests solely after generating the entire application.

```mermaid
flowchart LR
    RED[Red: failing behavior test] --> GREEN[Green: minimal correct code]
    GREEN --> REFACTOR[Refactor: improve design]
    REFACTOR --> RED
```

Unit tests should be the majority, supported by focused real-database integration tests and a small set of critical end-to-end journeys. Use deterministic fixtures, injected clocks where necessary, and no uncontrolled external calls or sleeps in unit tests. An illustrative target of 80% coverage of core business logic is useful, but quality of assertions matters more than the percentage.

### 11.2 Core unit test matrix

| Area | Cases |
|---|---|
| Auth | Valid/invalid login, missing authorization, wrong role where relevant. |
| Employee validation | Required fields, duplicate handling, invalid reference or status, salary field cannot bypass salary workflow. |
| Salary revision | Valid raise/decrease, negative or malformed values, out-of-range amount, unchanged salary, missing reason, stale version, zero previous salary. |
| History | Old/new amounts, correct currency and authenticated actor, initial revision semantics. |
| Analytics | Sum, average, min/max, odd/even median, zero salaries, empty population, currency groups, filters and rounding. |
| Pagination/filtering | Valid defaults, invalid page/limit, stable ordering, empty results, invalid salary range and missing currency. |
| Distribution | Inclusive/exclusive bucket boundaries and total counts matching selected population. |
| Frontend | Form validation, loading/error/empty states, currency formatting, filter reset, successful revision and conflict handling. |

### 11.3 Integration tests

Use an isolated PostgreSQL test database. Test migrations, foreign keys, unique constraints, salary creation/revision transactions, rollback on failure, concurrent stale-version requests, API auth, filtering and real SQL aggregate correctness. Assert that two simultaneous requests with the same expected version cannot both silently succeed. Verify employee profile updates cannot bypass salary revision rules.

### 11.4 E2E tests

Critical Playwright journey:

1. Log in as HR.
2. Open Employees and search/filter for a known synthetic employee.
3. Open employee details.
4. Submit a valid salary revision.
5. Confirm current salary, old/new history and actor/reason.
6. Confirm dashboard/analytics for the same currency reflect the change.
7. Log out and verify protected routes are inaccessible.

Additional high-value flows: invalid salary form, create employee and duplicate rejection, empty filters, unauthorized API request. Keep tests independent with resettable fixtures; do not depend on a shared deployed demo state.

### 11.5 CI and definition of done

For each completed feature: tests pass, lint/type checks pass, build succeeds as appropriate, validation/error handling is covered, code is reviewed, and documentation remains accurate. CI should run install from lockfile, lint, typecheck, unit tests, isolated integration tests and build; run critical E2E tests in a suitable CI environment. Document any checks not yet implemented instead of pretending they passed.

## 12. Implementation roadmap

Build incrementally in vertical slices. Do not ask an agent to generate the entire application in one step.

| Phase | Work | Exit criteria |
|---|---|---|
| 1. Product framing | Extract one-page requirements, clarify scope, assumptions and acceptance criteria. | Requirements reviewed and committed before code. |
| 2. Architecture | HLD, schema, API contracts, trade-offs, security and testing plan. | Key decisions documented; avoid excessive upfront design. |
| 3. Foundation | Initialize React/NestJS workspace, PostgreSQL/Prisma, lint/format/typecheck, basic CI. | Local apps start and initial checks pass. |
| 4. Database/seed | Migrations, constraints, deterministic 10,000-employee seed, demo user and initial histories. | Verified exact row count and valid reference data. |
| 5. Auth | Tests, login/logout, guards and protected UI/API. | Unauthorized access rejected; HR can sign in. |
| 6. Employee management | Tests, paginated API, search/filter/sort, create/edit/deactivate, frontend. | Complete HR employee-management workflow. |
| 7. Salary revisions | Test rules and concurrency; atomic revision/history; UI form and timeline. | Valid change and audit history work; rollback/conflict tested. |
| 8. Analytics | Test monetary rules; summary, department/country metrics and distribution; dashboard charts. | Correct currency-aware metrics with consistent filters. |
| 9. Hardening | Integration/E2E tests, security review, performance measurements, UX and refactor. | Core flows pass; limitations and real measurements recorded. |
| 10. Delivery | Deploy persistent database and app, smoke test, finalize docs, record video, submit. | Working reviewer access, repository, video and honest handoff. |

If time is constrained, preserve the core employee-list → salary-revision → analytics flow, required seed, deployment, tests and documentation. Do not sacrifice data correctness or invent unfinished functionality to expand scope. Defer optional features and document remaining limitations.

## 13. Incremental Git commits

Commit each reviewed change as a focused unit. Use short Conventional Commit subjects such as `docs: define MVP scope` or `test: cover stale salary edits`. Keep the main branch usable and record only work actually done.

## 14. AI-assisted development

ChatGPT helped draft the product and engineering plan from the assessment. Codex reviewed the plan, extracted the one-page requirements and contributor instructions, and prepared this documentation. An earlier Express and SQLite prototype remains outside this repository. Its tests and demo do not verify this design.

Follow [the contributor instructions](AGENTS.md) and record actual prompts, decisions and verification in `docs/ai-usage.md` as work proceeds.

## 15. Architecture and product trade-offs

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
| Deployment | Prefer a simple same-origin service plus persistent DB | Separate web/API hosting allows independent deploys but adds origin/security configuration. |
| AI in product | No chatbot in MVP | AI is required as a development method, not an end-user feature. |
| Import/export | Optional after core workflow | Import helps Excel migration but adds schema mapping, duplicate handling and validation complexity. |

Update this table when actual implementation decisions change. Do not overengineer merely to showcase expertise.

## 16. Deployment and demo

### 16.1 Deployment plan

```mermaid
flowchart TD
    G[Git repository] --> CI[CI: lint, types, tests, build]
    CI --> HOST[Deployed application over HTTPS]
    HOST --> WEB[React static build]
    HOST --> API[NestJS REST API]
    API --> DB[(Persistent PostgreSQL)]
```

Prefer a simple deployment serving the React build and API from the same origin, with persistent PostgreSQL. Separate frontend/backend hosting is acceptable if necessary; document CORS, session and deployment configuration. Select hosting provider based on actual availability and constraints at implementation time.

Deployment verification:

- Build from locked dependencies, configure runtime environment and secrets.
- Apply migrations and run the documented seed process once for the synthetic demo database.
- Verify the application URL, authentication, persistence, 10,000 employees, salary revision/history and currency-aware analytics.
- Smoke test after deployment; ensure the app remains accessible to reviewers and no real salary data or secrets are exposed.
- Document known hosting limitations, such as cold starts, shared demo state or temporary availability, if applicable.

### 16.2 Video demonstration (suggested 5–8 minutes)

| Segment | Demonstrate |
|---|---|
| Product framing | HR pain point, scope, exclusions and why analytics matter. |
| Architecture | React/NestJS/PostgreSQL modular monolith and currency decisions. |
| Employee workflow | Login, 10,000 records, search, filters, pagination and employee details. |
| Salary workflow | Revise salary, show old/new history and correct analytics update. |
| Analytics | Country/department/currency metrics and distribution. |
| Engineering quality | Actual unit/integration/E2E results, Git evolution, CI and documented performance. |
| AI use | Actual prompts, reviewed outputs, modifications and trade-offs. |
| Handoff | Deployed URL, repository, limitations and setup. |

Record the real working software and actual results; do not present mockups or planned features as completed work.

## 17. Submission checklist

- [x] One-page requirements document committed before implementation.
- [ ] Working React UI and backend with relational database.
- [ ] Deterministic seed script creates exactly 10,000 synthetic employees.
- [ ] Protected employee and salary-management workflows.
- [ ] Transactional salary revision history and concurrency protection.
- [ ] Currency-aware compensation analytics.
- [ ] Meaningful, fast, deterministic core unit tests.
- [ ] Focused integration and critical Playwright E2E tests.
- [ ] Lint, type checks, build and CI verified; failures documented if any.
- [ ] Incremental, authentic Git history.
- [ ] Requirements, design, trade-offs, AI usage and performance artifacts committed.
- [ ] Setup instructions tested from a clean checkout.
- [ ] Functional deployment and persistent database verified.
- [ ] Video demo recorded and accessible to reviewers.
- [ ] Repository link, live application link, video link and reviewer access details ready.
- [ ] Reply to original assessment email with repository and supporting links.

### Assessment evidence mapping

| Evaluation criterion | Evidence to provide |
|---|---|
| Product thinking | Requirements, user journeys, analytics and scope decisions. |
| Engineering fundamentals | Validation, relational model, currency correctness, concurrency and transactions. |
| Design decisions | Architecture and trade-offs, avoiding unnecessary complexity. |
| Production-quality code | Maintainable modules, clear types, security and error handling. |
| Testing | Actual deterministic unit tests, integration tests and E2E results. |
| Intentional AI usage | Real prompts, review decisions and verification evidence. |
| Incremental development | Genuine Git commits and feature evolution. |
| Delivery ownership | Deployed application, reproducible setup, video and limitations. |
