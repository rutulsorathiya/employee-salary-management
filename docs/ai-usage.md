# AI-assisted development

## Product decisions

The project owner chose a local HR application with separate React and Express projects, PostgreSQL, strict TypeScript and Material UI. Other decisions included shared Zod validation, repository-based database access, automatic employee IDs and a reproducible synthetic dataset.

## Implementation

AI assistance contributed to the project plan, database schema, migrations, seed scripts, API routes, React components, tests and documentation. The work included these features.

- Authentication uses short-lived access tokens, a server-backed refresh session and authorization checks on protected endpoints.
- The employee directory supports server-side search, filters, sorting and pagination. PostgreSQL generates employee IDs. Stable UUIDs preserve existing profile links and salary history.
- Salary updates and history entries share a transaction. Version checks prevent conflicting edits. Reports keep currencies separate.
- The web client uses Axios, query caching, inline validation, responsive navigation and Material UI menus. Successful sign-out clears earlier notifications.

## Verification and maintenance

AI-assisted checks included testing malformed salary filters, validating salary calculations on synthetic records and checking browser flows on desktop and mobile layouts. Database migration checks compared employee and history records before and after the primary key change.

The project owner requested standalone documentation and branding. AI assistance updated the UI, package and database names, authentication identifiers, documentation and examples.

See the [testing strategy](testing-strategy.md) for coverage and the [local setup guide](local-setup.md) for reproducible checks. The [performance notes](performance.md) describe measured results and their limits.
