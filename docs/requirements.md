# ACME employee salary management requirements

## Goal and user

Enable an ACME HR manager to manage employee salary information and answer compensation questions accurately, securely and efficiently without relying on multiple Excel spreadsheets.

## MVP scope

- Authenticate HR users and protect salary information.
- Manage employee profiles, including employee ID, name, email, job title, department, country and active/inactive status.
- Find employees through search, filters, sorting and server-side pagination.
- View and revise gross annual base salary in the employee's currency, with a reason and an auditable revision history.
- Present headcount, total annual base salary, average, median, minimum, maximum and salary distribution, with country, currency and department filters.
- Provide deterministic synthetic seed data for exactly 10,000 employees, a locally runnable app, core automated tests and a video demo.

## Product assumptions

- Salary means gross annual base salary, excluding tax, deductions, bonuses and benefits.
- HR manager is the only required persona. Multiple HR accounts may share the same authorization role; no employee portal or approval workflow.
- Salary revisions take effect immediately. Historical revisions are retained; employees are deactivated rather than hard deleted.
- Analytics default to active employees. Monetary statistics are grouped by currency; different currencies are never summed, averaged or ranked as equivalent amounts.
- Countries and departments are predefined reference data. Currency changes and employee international transfers requiring a currency change are outside the MVP.

## Acceptance criteria

- An authenticated HR manager can locate, view, create, edit and deactivate employee records, and revise salaries with a visible history.
- Reject negative or malformed salaries, duplicate employee identifiers and stale edits. Zero is valid. Save the initial salary and each change together with its history entry.
- For an empty selection, count and total are zero. Average, median and extremes display as unavailable.
- Employee listing stays paginated with 10,000 seeded employees; core business rules are covered by meaningful tests.
- A reviewer can install the local demo from source and reproduce the synthetic dataset. The candidate requested local delivery in place of the assessment's hosted demo.

## Deliberate exclusions

Actual payroll processing, tax, payslips, benefits, attendance, leave, employee self-service, approval workflows, future-dated revisions and automatic FX conversion are excluded because they introduce business, regulatory or historical complexity beyond the core salary-management problem. CSV import/export may be added only after core features are complete; the MVP focuses first on reliable management and analytics. No chatbot, microservices or distributed infrastructure without a demonstrated need.
