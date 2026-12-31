# Database design

## Entity relationships

```mermaid
erDiagram
    DEPARTMENTS ||--o{ EMPLOYEES : contains
    COUNTRIES ||--o{ EMPLOYEES : locates
    EMPLOYEES ||--o{ SALARY_REVISIONS : has
    USERS o|--o{ SALARY_REVISIONS : records

    USERS ||--o{ SESSIONS : owns
    SESSIONS {
      string token_digest PK
      uuid user_id FK
      string csrf_token
      datetime expires_at
    }
    DEPARTMENTS {
      uuid id PK
      string name UK
    }
    COUNTRIES {
      string code PK
      string name UK
    }
    EMPLOYEES {
      uuid id UK
      string employee_code PK
      string name
      string email UK
      string job_title
      uuid department_id FK
      string country FK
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
      int employee_version
      string kind
      datetime created_at
    }
    USERS {
      uuid id PK
      string name
      string email UK
      string password_hash
      string role
    }
```

`changed_by` may be null for a synthetic seed/system initial entry, but must identify the authenticated HR actor for interactive changes. `previous_salary_minor` is nullable for initial entries. The [schema](../apps/api/db/001.sql) enforces revision constraints. The [employee repository](../apps/api/src/components/employee/employee.repository.ts) supplies the HR actor on new profiles.

## Integrity and monetary representation

- Unique employee code and normalized email; unique country code and department name.
- Foreign keys for department, country, employee and HR actor; protect historical records from cascading deletion.
- Non-negative salary constraint, valid supported currency and status values, positive version number.
- Use PostgreSQL `BIGINT` for integer minor units; a 32-bit integer may overflow for annual salary amounts. For INR, ₹15,00,000 is stored as `150000000` paise.
- Do not use JavaScript floating-point arithmetic for monetary calculations. Use BigInt or decimal arithmetic as appropriate, including exact decimal aggregate results.
- Serialize large monetary values to JSON as strings; avoid passing raw JavaScript BigInt to JSON serialization. Parse validated decimal strings and format by ISO currency. The maximum is 999,999,999.99 major units per employee. Validate before parsing into minor units.
- Use UTC timestamps and format dates in the UI. Display explicitly labeled UTC in the MVP.
- Use SQL transactions for employee creation with initial salary history and for subsequent salary revisions.

## Keys and indexes

[Migration 002](../apps/api/db/002-employee-id.sql) promotes `employees.employee_code` to the primary key. The UUID in `employees.id` remains unique and is the target of `salary_revisions.employee_id` and API links. The code sequence starts above the largest existing standard code, with a minimum starting point of EMP-10001.

| Table | Index or constraint | Purpose |
| --- | --- | --- |
| employees | `employee_list (status, name, id)` | Directory ordering with a stable UUID tie-breaker |
| employees | `employee_filters (currency, country, department_id)` | Currency, country and department filters |
| employees | Unique email | Reject duplicate work emails |
| salary_revisions | Unique (employee_id, employee_version) | Keep a single salary event per employee version |
| sessions | Primary key on token_digest | Look up the current session |

History is sorted by creation time and revision UUID descending. To evaluate an additional index, measure the actual query with `EXPLAIN (ANALYZE, BUFFERS)` on synthetic data.

## Seed strategy

[Setup](../apps/api/db/migrate.ts) records applied files in `migrations` and executes them in a single transaction under an advisory lock. [Seed SQL](../apps/api/db/seed.sql) uses `generate_series` and deterministic expressions for names, codes, emails and pay. UUIDs and timestamps vary between installations.

The six departments are Engineering, Finance, People, Operations, Product and Sales. A fresh database contains 10,000 employees, 10,000 initial salary entries and two subsequent revisions. [Migration 003](../apps/api/db/003-inactive-employees.sql) marks 100 untouched demo profiles inactive. [Migration 004](../apps/api/db/004-salary-history.sql) adds two revisions to Aarav A. Adams if his profile is still at version 1. See the [country totals and verification queries](local-setup.md#verify-your-installation).

## Write invariants

- Trim and lowercase email addresses before enforcing uniqueness. PostgreSQL assigns the employee code primary key using a sequence. The unique UUID remains the target for salary history references and API links. Concurrent inserts receive distinct codes. Failed inserts can leave gaps. Require known country and department IDs. A country does not determine currency.
- Use ACTIVE and INACTIVE. A new employee starts ACTIVE at version 1. Create an INITIAL history row at version 1 with a null previous salary. Only a system seed entry may omit the actor. User-created records identify the HR user.
- Restrict annual pay to 0 through 99,999,999,999 minor units. INR, USD, GBP and EUR each have two fractional digits. Reject precision beyond two decimals at input. Never convert currency during a profile change.
- For profile changes, allow only the documented mutable fields. For both kinds of edit, condition the update on employee ID and expected version, then increment the version. Return 404 for a missing employee or 409 for a stale version. Profile changes can leave gaps in revision version numbers.
- For a revision, read the old salary in the transaction, reject a stale version before comparing values, then require a different amount and a nonblank reason. Use a conditional update even after the read. Insert a REVISION entry with the saved previous amount, new amount, unchanged currency, resulting version, authenticated actor and database timestamp. Roll back both writes if either fails.
- Enforce unique (employee_id, employee_version) and check history kind, amount bounds and nullability in SQL. A future production role should have only SELECT and INSERT on history. Local demo credentials own the database. Use restrictive foreign keys. Never delete employees through the API.
- Use the SHA-256 digest of the random refresh token as the session primary key for lookup and purge expired rows by expires_at. Store timestamps as timestamptz. Use server-side expiry regardless of cleanup timing.

## Reporting precision

Group by currency before ordering monetary values or computing aggregates. Use PostgreSQL numeric sums and exact counts. For the median, order by pay and ID within each currency, select the middle one or two rows and average them as numeric values. Avoid converting salaries to double precision. Round means and medians once to the nearest minor unit, with ties rounded up. Totals may exceed the individual cap. Serialize all monetary fields as decimal integer strings.

For a selected currency with no matches return one empty summary with zero headcount and total, and null statistics. With no currency and no matches return zero headcount and no currency groups. Country and department breakdowns omit empty groups. Preserve zero-valued salaries in all calculations.

## Revision counts

The [analytics repository](../apps/api/src/components/analytics/analytics.repository.ts) joins `salary_revisions.employee_id` to `employees.id`. Only `REVISION` rows count. A raise and a pay cut for the same employee in one month contribute two events. Months without events are filled with zero.

Filters use the current employee record. For example, if someone moves from Sales to Product, their earlier revisions appear under Product. The chart measures revision activity for today's workforce. It cannot reconstruct historical department membership.
