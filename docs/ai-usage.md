# AI usage and review

## Phase 1 - Product framing

ChatGPT helped prepare the project plan from the assessment. The user directed Codex to follow that plan and publish only an initial documentation commit. Codex extracted the requirements, planning README and contributor instructions. The private repository started at `0d9fb5e`. An earlier Express and SQLite prototype remains outside this repository. Its test results do not apply here.

## Phase 2 - System design

The user requested the next planned step. Codex extracted and refined the architecture, schema and test plan, defined the OpenAPI operations and documented transaction, authorization and reporting rules. No application code was requested for this phase.

Decisions proposed by Codex for review include server-side sessions with an eight-hour expiry, a maximum annual salary of 999,999,999.99 in each supported currency, half-up rounding for summary statistics and fixed distribution bands. The assessment did not specify those values. Confirm the assumptions with HR before a real rollout.

The OpenAPI file passed structural validation with Swagger CLI 4.0.4. Runtime behavior, database rollback, authorization, CI and latency still require verification after implementation.
Static checks matched all 16 operations against the original route list, checked authentication and CSRF declarations, resolved local links, and validated example payloads, salary boundaries and profile field restrictions against the schemas.

## Backend clarification

The user specified Node.js directly. Codex checked the assessment, which leaves framework selection open, and revised the proposed backend to use TypeScript with the built-in `node:http` server. This change affects the design only. The API contract and database design remain unchanged.

## Phase 3 - Framework dependencies

The user chose Express on Node.js and allowed Material UI or shadcn for React. This supersedes the earlier native HTTP proposal. Codex selected Material UI to retain the planned component library, checked React peer compatibility and pinned dependencies in two npm workspaces. A clean install with strict peer checks passed. A temporary local check rendered a Material UI button with React and verified the HTTP 200 response and markup through Express. Browser testing and application startup remain pending.

## Role and assessment review

The user requested a review against the job description before publishing the work. Codex compared [Incubyte's listing](https://incubyte-incubyte.zohorecruit.in/jobs/Careers/141457000010183838) with the assessment, workspace manifests and design documents. The README now connects HR user stories to acceptance examples and distinguishes current evidence from pending checks. Browser extension experience and LLM familiarity are role qualifications. Neither requires adding a new feature to the salary application.

Phase 3. The user requested shared validators, repository-based DB access and selective hooks following react-mini-store. Codex set up Node 26, Vite, strict TypeScript, Oxlint and CI. Five health and validation tests passed with a local production build.

Phase 4. Verified the transactional 10,000-row seed and a second setup run. Fixed Windows encoding by creating separate UTF-8 databases. Raw PostgreSQL repositories replace the proposed Prisma layer to keep parameterized queries and transaction boundaries explicit.

Phase 5. Auth tests first returned 404 instead of 401. Implemented session repositories and shared login validation. Seven tests passed including expiry, origin, CSRF and logout checks against a separate PostgreSQL schema.

Phase 6. Added employee repositories, URL filters, debounced search and profile forms. Eight tests passed, including duplicate rejection, Unicode names, paginated seed counts and history retention.

Phase 7. Added salary revision form, immutable history and atomic writes. Verified one successful concurrent edit, one conflict and rollback of a failed history insert. Nine tests passed.

Phase 8. Codex added SQL reporting, dashboards and acceptance tests for mixed currencies, exact medians and band boundaries. All ten tests passed with the local integration database.

Phases 9 and 10. The user requested local delivery only. Codex implemented local setup, tested a clean npm ci and repeat seed, and switched to pg_ctl on Windows after observing an orphaned PostgreSQL process. The isolated copy passed verification and confirmed clean shutdown. Final project verification passed strict TypeScript, lint, 13 tests with none skipped, the Vite build and desktop and mobile Edge workflows. The benchmark used isolated synthetic data.

Recorded the HR journey with disposable credentials, documented the local workflow and confirmed 10,000 distinct employees with matching initial history in the running UTF-8 database. No external deployment or remote CI run was performed.

Local configuration. Codex preserved existing credentials, aligned the environment template with automatic setup and tested custom database ports. All 14 tests and the browser workflow passed.

## Separate React and Express projects

The user requested distinct projects and CORS. Codex separated the manifests, lockfiles, TypeScript settings and servers within one repository. Shared validators and the PostgreSQL bootstrap remain at the root. A preflight test reproduced a 500 before middleware was added. Afterward, all 15 tests and the cross-origin browser workflow passed locally and in a fresh installation. Login, page reload and logout were also checked on localhost ports 5173 and 3100.

## JWT authentication

The user requested JWT authentication. Codex added signed HttpOnly cookies, retained database-backed revocation and CSRF protection, and updated local signing key setup. All 18 tests passed. A live Edge check verified signature, session persistence across reload and a 401 response on replay after logout.

## HR login, logout and API rate limits

The user requested a JWT in the login response, a redirect into the HR modules, authorization checks and rate limits on every API. Codex wrote failing tests for the response, CORS and shared limits, then updated Express and React. React keeps the Bearer token in memory and uses the existing HttpOnly cookie after refresh. Codex selected 300 requests per minute per IP for local use and retained the stricter login limits. The final local run passed 20 tests and the browser workflow. A separate localhost request confirmed that logout invalidates a previously accepted Bearer token.

## React project structure

The user asked to follow the sibling react-mini-store project. Codex reviewed its source organization and applied the relevant patterns to the TypeScript salary client. Routing, the HR layout, session context, query hooks, typed API services, validators, styles and formatting now have separate modules. Shared Zod contracts remain the common validation rules for Express and React. Codex added form payload tests before extracting the parsers, covered salary percentage rounding and checked currency filters and range reset in the running Vite app. The reference project was read only.

## Express architecture

The user requested a backend architecture improvement. Codex separated Express routes, middleware, business services, security helpers and PostgreSQL repositories. The HR check now sits above every protected router in app.ts. Codex wrote isolated salary service tests and a PostgreSQL regression test that reproduced a 401 on the previous session after a failed replacement. The session repository now deletes the prior session and saves its replacement in one transaction. All 27 tests and the browser workflow passed locally. A separate smoke test checked the running API with the seeded HR account.

## Pre-commit checks

The user requested Prettier, ESLint and Husky. Codex replaced Oxlint with a shared ESLint configuration for TypeScript and React Hooks, kept the existing Prettier style and added a Husky pre-commit hook using lint-staged. The hook checks staged files without applying automatic fixes. Full formatting and lint checks run in the existing CI workflow through npm run check. ESLint identified an effect that reset the employee search field and incomplete debounce dependencies. Codex adjusted the component and tested the hook in an isolated Git repository. An unused variable and a separate formatting violation each blocked a commit. A clean change passed.

## Express feature organization

The user requested an architecture review against a local TypeScript microservice. Codex inspected its two Express routing layouts and chose feature folders, centralized route registration, typed controllers and validation middleware for this API. The project retains shared Zod schemas, native TypeScript execution and PostgreSQL repositories. Codex added a failing request-ID test, implemented server-generated IDs, and extended tests for authorization order and salary history validation. The local verification run passed all 28 tests and the browser workflow. The reference repository remained read-only.

## Source spacing

The user requested clearer vertical spacing in React and Express. Codex followed the existing spacing edits in the API entry point and salary module, grouped related statements and separated methods, JSX sections and CSS rules. The application diff was checked against Git to confirm only blank lines changed. ESLint Stylistic now checks statement spacing in both apps and the shared TypeScript contracts.

## Express controller methods

Codex reviewed the local platform component structure and adapted its route and controller classes. Routes declare validation before the controller method, and protected features share the HR middleware. Employee integration tests now check email normalization, trimmed search input and numeric pagination.

## Access and refresh tokens

The user requested short-lived access JWTs and a server-revocable refresh cookie. Codex retained Argon2id, jose and the shared fetch client, added a 15-minute JWT lifetime and selected a fixed seven-day refresh session. Tests cover the expiry boundary, cookie attributes, protected routes, refresh after reload, concurrent unauthorized responses and logout revocation.

## Form validation and notifications

The user requested consistent inline form errors and toast messages. Codex added shared Material UI notifications, connected Zod issues to form controls and added field identifiers to selected API errors. A failing form test reproduced how a salary conversion error could hide other invalid fields. Browser checks cover login, employee creation and editing, salary revisions and salary range filters.

## Axios client migration

The user requested Axios throughout React following the local mini-store example. Codex reviewed its service layout and adapted the separate clients, timeout, authentication interceptors and error normalization to TypeScript. The salary app retains its HttpOnly refresh cookie and in-memory access token. Tests cover error mapping and replay of a rejected salary update after session renewal.

## Inline validation feedback

The user requested one error message per problem. The shared form hook now skips error toasts for fields with inline feedback. Browser checks cover empty login inputs and a duplicate employee ID, while incorrect credentials still produce a toast.

## Local session recovery

Codex identified a running API process that predated the refresh endpoint. After restarting the API, an isolated browser with an obsolete cookie reached sign-in on reload. A regression test reproduced a separate startup failure on an existing database. The demo password length check now runs only when the initial seed is pending.

## Local demo credentials

The user selected a fixed HR password for the local demo. Codex updated the local environment, seed validation, setup guide and test fixtures. Database credentials and JWT signing keys remain randomly generated.

## Application typography

The user requested Mulish through Google Fonts. Codex added the variable font stylesheet to the React entry page and configured the Material UI theme to use Mulish with system fallbacks.

## Login password visibility

Codex added a show and hide button inside the login password field. Browser checks cover the initial masked state, mouse and keyboard activation, and preservation of the typed value.

## Loading states

Codex replaced linear page loaders with Material UI skeletons shaped like the session screen, dashboard, employee forms, directory, profile and history. Background refreshes retain cached results. Browser checks hold API responses until the placeholders are visible.

## Responsive sidebar

The user requested a left sidebar with a hamburger menu. Codex added a collapsible desktop sidebar and a Material UI drawer on smaller screens, updated the session loading layout and added browser checks for navigation, nested active links, dismissal and sign-out.

## Sidebar transitions

Codex added CSS transitions for the desktop sidebar and its labels, adjusted the drawer slide on small screens and respected reduced-motion settings. Browser checks wait for the sidebar to settle and compare icon positions in both states.

## Employee table sorting

Codex moved employee name sorting to the table heading and removed the sorting dropdown and separate direction button. The salary column remains sortable when a currency is selected. Browser tests exercise both name directions, keyboard activation, pagination reset and the currency filter.

## Toast position

Codex set the shared Material UI snackbar to the bottom right for success and error messages.

## Assessment review

Codex compared the candidate brief with the requirements, commit history, local installation, API and browser flows. A failing regression test exposed a malformed salary filter that reached integer conversion. Zod now stops validation before that conversion. The standalone server command delegates to the API package. Codex also compared the API metrics to independent calculations on 10,000 synthetic rows, reran the local benchmark, exported the existing requirements as one A4 page and recorded the updated HR workflow. The candidate chose local delivery. Hosting and submission by email remain separate.

## Automatic employee IDs

The user requested system-generated employee IDs as primary keys. Codex updated the form, request validation, database migration and tests. The migration retains unique UUIDs for existing URLs and salary history. Tests cover concurrent creation and rejection of client-supplied IDs.

## Material UI dropdowns

The user requested styled option overlays across the app. Codex replaced native selects with Material UI controls, updated form focus handling and changed browser tests to select visible menu options. Keyboard checks covered the directory filters at 320, 390 and 1440 pixels.
