# AI-assisted development

## Product decisions

The project owner chose a local HR application with separate React and Express projects, PostgreSQL, strict TypeScript and Material UI. Other decisions included shared Zod validation, repository-based database access, automatic employee IDs and a reproducible synthetic dataset.

## Implementation

AI assistance contributed to the project plan, database schema, migrations, seed scripts, API routes, React components, tests and documentation. The work included these features.

- Authentication uses short-lived access tokens, a server-backed refresh session and authorization checks on protected endpoints.
- The employee directory supports server-side search, filters, sorting and pagination. PostgreSQL generates employee IDs. Stable UUIDs preserve existing profile links and salary history.
- Salary updates and history entries share a transaction. Version checks prevent conflicting edits. Reports keep currencies separate.
- The web client uses Axios, query caching, inline validation, responsive navigation and Material UI menus. Successful sign-in and sign-out clear earlier notifications without displaying a confirmation.

## Verification and maintenance

AI-assisted checks included testing malformed salary filters, validating salary calculations on synthetic records and checking browser flows on desktop and mobile layouts. Database migration checks compared employee and history records before and after the primary key change.

The project owner requested standalone documentation and branding. AI assistance updated the UI, package and database names, authentication identifiers, documentation and examples.

See the [testing strategy](testing-strategy.md) for coverage and the [local setup guide](local-setup.md) for reproducible checks. The [performance notes](performance.md) describe measured results and their limits.

## Interface and documentation updates

AI assistance added full country names, screen-specific browser titles and labeled status dots. The salary history table became a responsive timeline. Tests cover status changes, sign-in and sign-out behavior, employee profile details and revision history.

The owner requested sample inactive employees and two revisions for Aarav A. Adams. The seed updates preserve previous edits and include checks for repeated setup.

The documentation review compared the project guides with package scripts, React routes, Express routers, migrations and tests. It also refreshed the walkthrough and local benchmark results.

The product tour uses screen captures from a scripted browser session with isolated synthetic data. AI assistance contributed the sequence, captions, animated pointers, music and chapter markers. The salary example checks the INR total before and after the raise.

AI assistance reproduced an accidental page size selection and added browser checks for opening, dismissing and selecting employee page sizes.

A comparison of PostgreSQL repository patterns led to retaining parameterized SQL and adding idle connection error handling, rollback failure isolation and tests for failed history writes.

AI assistance separated Dashboard and Analytics, implemented workforce and revision queries, and added API and browser checks for the two views.

AI assistance refreshed the desktop and mobile tour, updated its chapters and transcript, and documented the differences between workforce counts and filtered salary reports. It also updated the one-page requirements and added local API restart guidance.

AI assistance checked the README in a temporary Windows x64 clone with a separate database port. The root npm 10.9.2 launcher used Node 22.14.0 and emitted engine warnings even though the shell selected Node 26.15.1. The README now checks both versions. Installation completed and two seed runs left 10,000 employees, 10,000 initial salaries and two revisions.

AI assistance identified that the API build only checked types, configured JavaScript emission for the server and shared contracts, and added separate build artifacts and a compiled API health check to GitHub Actions.

AI assistance verified the pooled Neon employee count and prepared same-origin routing for the Vercel demo. Local checks covered the production build, health endpoint and rejection of an unauthenticated dashboard request.

The first hosted browser check caught extra query parameters introduced by a named Vercel rewrite. Switching to a route without named captures preserved strict validation. A second check verified login, Dashboard after reload, Analytics with an INR filter, the directory and logout on the production domain.
