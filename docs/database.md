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
      string name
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
      datetime created_at
    }
```

`changed_by` may be null for a synthetic seed/system initial entry, but must identify the authenticated HR actor for interactive changes. `previous_salary_minor` is nullable for initial entries. Define these nullability rules in migrations and service validation.

## Integrity and monetary representation

- Unique employee code and normalized email; unique country code and department name.
- Foreign keys for department, country, employee and HR actor; protect historical records from cascading deletion.
- Non-negative salary constraint, valid supported currency and status values, positive version number.
- Use PostgreSQL `BIGINT` for integer minor units; a 32-bit integer may overflow for annual salary amounts. For INR, ₹15,00,000 is stored as `150000000` paise.
- Do not use JavaScript floating-point arithmetic for monetary calculations. Use BigInt or decimal arithmetic as appropriate, including exact decimal aggregate results.
- Serialize large monetary values to JSON as strings; avoid passing raw JavaScript BigInt to JSON serialization. Parse validated decimal strings and format by ISO currency. The proposed limit is 999,999,999.99 major units per employee. Validate before parsing into minor units.
- Use UTC timestamps and format dates in the UI. Display explicitly labeled UTC in the MVP.
- Use SQL transactions for employee creation with initial salary history and for subsequent salary revisions.

## Potential indexes

| Index | Purpose |
|---|---|
| Unique employee code and normalized email | Lookup and duplicate prevention. |
| Employee status / country / department | Common active-workforce filters; choose composite ordering using actual query plans. |
| Employee currency and salary | Currency-scoped range and sort queries. |
| Salary revisions employee ID + timestamp + ID | Stable chronological history lookup. |
| Name search | Case-insensitive substring search may not benefit from a normal B-tree; add trigram index only if measurements justify it. |

Measure index performance on representative data. Inspect real queries with PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` before adding unnecessary indexes.

## Seed strategy

- Exactly 10,000 synthetic employees; no real personal or salary data.
- Fixed pseudorandom seed; stable employee codes, unique emails and reproducible data distributions.
- Seed distribution by country: India 5,000; United States 2,500; United Kingdom 1,500; Germany 1,000.
- Include Engineering, Product, Finance, HR and Operations, with several job titles and plausible local-currency salary ranges.
- Create reference data, demo HR user and initial history. The sample timeline for EMP-00382 includes two revisions and the current salary matches the latest entry. Mark every 100th seeded profile inactive to provide 9,900 active and 100 inactive employees.
- Batch inserts in a safe, repeatable seed process. Never silently wipe an existing production database; document explicit development reset behavior.
- Verify row counts, uniqueness, referential integrity and reproducibility. Keep unit test fixtures small and separate from the 10,000-record dataset.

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
