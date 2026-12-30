# ACME Employee Salary Management

ACME's HR team manages salaries for 10,000 employees across several countries in spreadsheets. This project aims to give HR one place to find an employee, revise their annual base salary, review the history and understand pay within each currency.

**Phase 3 - Foundation started.** The API and web workspaces contain the framework dependencies. Application entry points, TypeScript tooling, database setup and CI are pending.

Run `npm ci` at the repository root to install both workspaces. Use `npm exec -- node -v` to check the local runtime. Start scripts will follow with the application entry points.

- [Architecture, security and trade-offs](docs/architecture.md)
- [Database and transaction design](docs/database.md)
- [API conventions](docs/api-contracts.md) and [OpenAPI contract](docs/openapi.yaml)
- [Testing strategy](docs/testing-strategy.md)
- [AI usage](docs/ai-usage.md)

Start with the [one-page requirements](docs/requirements.md). Contributors should read the [project instructions](AGENTS.md) before working on a phase.

## 1. Assessment brief

The assessment calls for a working React application, a relational database, exactly 10,000 seeded employees, deterministic tests, a deployed demo and a video walkthrough. Incremental commits and supporting documents should show how decisions evolved and how AI contributed. The tools, features and performance targets below are proposals for meeting those goals.

### Engineering approach

The [Incubyte Software Craftsperson II role](https://incubyte-incubyte.zohorecruit.in/jobs/Careers/141457000010183838) informs our engineering priorities. The assessment defines the HR workflows. The table separates current evidence from the checks still needed for delivery.

| Area | Current evidence | Next verification |
| --- | --- | --- |
| React, Node.js and TypeScript | React, Material UI and Express workspace manifests and lockfile | Compile both apps with strict TypeScript and start them from a clean checkout. |
| PostgreSQL and data integrity | [Schema and write invariants](docs/database.md#write-invariants) | Apply migrations, verify the 10,000-person seed and test concurrent revisions against PostgreSQL. |
| Test-first development and browser testing | [Acceptance fixtures](docs/testing-strategy.md#acceptance-fixtures) | Start each behavior with a failing test. Run the critical HR journey in Playwright. |
| Web security | [Session boundary](docs/architecture.md#session-and-security-boundary) and [API contract](docs/openapi.yaml) | Exercise rejected origins, missing credentials, expired sessions and logout. |
| Continuous delivery and ownership | [Delivery plan](#161-deployment-plan) | Automate checks in CI, deploy and verify persistence and reviewer access. |
| AI-assisted development | [AI usage log](docs/ai-usage.md) | Record actual prompts, decisions and review results with each increment. |

## 2. Product requirements

The [requirements document](docs/requirements.md) defines the MVP, assumptions, acceptance criteria and exclusions. The following sections describe the proposed behavior in more detail.

### HR user stories

| As an HR manager, I want to… | Acceptance example |
| --- | --- |
| Find a person by employee code so I can identify the right record. | Given two employees with the same name, searching for a unique full code returns the intended employee without loading the entire directory. |
| Correct an employee's job title without changing pay. | A profile edit preserves salary and history. A profile request containing a salary field fails without changing the record. |
| Record a raise with a reason so another manager can audit it. | Two managers submit changes against version 4. One succeeds, the other sees a conflict, and history contains one new entry with the actor and reason. |
| Compare pay by department so I can explain differences accurately. | A department with active INR and USD salaries has one headcount and separate monetary summaries for each currency. Deactivation changes the default report and preserves history. |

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

Empty results: headcount and total are zero; average, median, minimum and maximum are null/N/A. No division by zero or misleading chart values. Use the [reporting precision rules](docs/database.md#reporting-precision).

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
| Frontend | React 19.3.1 + TypeScript, Vite |
| Component library | Material UI 9.6.0 with Emotion |
| Routing | React Router |
| Server state | TanStack Query |
| Forms | React Hook Form |
| Frontend validation | Zod |
| Charts | Recharts |
| Backend | Node.js 26.15.1 LTS + Express 5.3.0 + TypeScript |
| Database | PostgreSQL |
| ORM / migrations | Prisma |
| API | REST, JSON, Swagger/OpenAPI |
| Authentication | Server-side sessions with a secure HttpOnly cookie and CSRF protection. |
| Backend unit/integration | Jest, Supertest |
| Frontend unit/component | Vitest, React Testing Library |
| End-to-end | Playwright |
| Code quality | ESLint, Prettier, strict TypeScript |
| Local infrastructure | Docker Compose |
| CI | GitHub Actions |
| AI tools | Codex, ChatGPT or another agentic coding assistant |

**Why PostgreSQL?** Relational constraints, atomic transactions, flexible filtering and native aggregate capabilities match the problem; it is also relevant to the applied role. SQLite is permitted by the assessment and is a simpler fallback if deployment constraints justify it.

**Why Express?** Express routers group endpoints by feature. Shared middleware handles request limits, session checks, validation and error responses. Business rules stay in TypeScript services.

**Why Material UI?** Its React 19 support and existing table, pagination, form and dialog components fit the planned HR workflows. Use one shared theme and test keyboard navigation and focus management.

**Why TanStack Query instead of Redux?** Most shared state is server data. Query caching, invalidation and loading/error handling solve the actual problem; ordinary local state is enough for other UI interactions.

## 5. Architecture

[Architecture and security](docs/architecture.md)

## 6. Database design

[Schema, constraints and seeding](docs/database.md)

## 7. API contracts

[API conventions and examples](docs/api-contracts.md)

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
│   ├── openapi.yaml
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

See the [session and security boundary](docs/architecture.md#session-and-security-boundary).

## 11. Testing and TDD

[Test plan and acceptance fixtures](docs/testing-strategy.md)

## 12. Implementation roadmap

Build incrementally in vertical slices. Do not ask an agent to generate the entire application in one step.

| Phase | Work | Exit criteria |
|---|---|---|
| 1. Product framing | Extract one-page requirements, clarify scope, assumptions and acceptance criteria. | Requirements reviewed and committed before code. |
| 2. Architecture | HLD, schema, API contracts, trade-offs, security and testing plan. | Key decisions documented; avoid excessive upfront design. |
| 3. Foundation | Initialize React and Express workspace, PostgreSQL/Prisma, lint/format/typecheck, basic CI. | Local apps start and initial checks pass. |
| 4. Database/seed | Migrations, constraints, deterministic 10,000-employee seed, demo user and initial histories. | Verified exact row count and valid reference data. |
| 5. Auth | Tests, login/logout, session checks and protected UI/API. | Unauthorized access rejected; HR can sign in. |
| 6. Employee management | Tests, paginated API, search/filter/sort, create/edit/deactivate, frontend. | Complete HR employee-management workflow. |
| 7. Salary revisions | Test rules and concurrency; atomic revision/history; UI form and timeline. | Valid change and audit history work; rollback/conflict tested. |
| 8. Analytics | Test monetary rules; summary, department/country metrics and distribution; dashboard charts. | Correct currency-aware metrics with consistent filters. |
| 9. Hardening | Integration/E2E tests, security review, performance measurements, UX and refactor. | Core flows pass; limitations and real measurements recorded. |
| 10. Delivery | Deploy persistent database and app, smoke test, finalize docs, record video, submit. | Working reviewer access, repository, video and honest handoff. |

If time is constrained, preserve the core employee-list → salary-revision → analytics flow, required seed, deployment, tests and documentation. Do not sacrifice data correctness or invent unfinished functionality to expand scope. Defer optional features and document remaining limitations.

## 13. Incremental Git commits

Commit each reviewed change as a focused unit. Use short Conventional Commit subjects such as `docs: define MVP scope` or `test: cover stale salary edits`. Keep the main branch usable and record only work actually done.

## 14. AI-assisted development

[AI contributions and verification](docs/ai-usage.md)

## 15. Architecture and product trade-offs

[Design trade-offs](docs/architecture.md#trade-offs)

## 16. Deployment and demo

### 16.1 Deployment plan

```mermaid
flowchart TD
    G[Git repository] --> CI[CI: lint, types, tests, build]
    CI --> HOST[Deployed application over HTTPS]
    HOST --> WEB[React static build]
    HOST --> API[Express REST API]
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
| Architecture | React/Express/PostgreSQL modular monolith and currency decisions. |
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
