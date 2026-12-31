# API conventions

[OpenAPI 3.0.3](openapi.yaml) defines request and response shapes under `/api`. This document defines rules that span fields or requests. These routes run on the local Express server. See the README for startup instructions.

## Browser access

The React project runs at http://localhost:5173 and calls http://localhost:3100/api directly. Set APP_ORIGIN to the exact UI origin. Set VITE_API_ORIGIN to the API origin without /api. Preflight requests are handled before session lookup. CORS allows GET, POST and PATCH with Authorization, Content-Type and X-CSRF-Token. Enable credentials on login, refresh and logout. Requests with an untrusted Origin receive 403.

## Requests and access

Every API response includes a server-generated UUID in `X-Request-Id`, including errors and rate-limit responses. The configured browser origin can read this header. Use it to correlate unexpected failures with the API log.

Send JSON bodies up to 12 KB. The validated body and query schemas reject unknown fields. Repeated scalar query values fail validation. Email addresses are trimmed and lowercased. Passwords are passed through unchanged. Accept country codes from the reference endpoint and use them as country foreign keys. Use UUIDs for employee paths and department IDs. The API returns the system-generated employee ID as `employeeCode`. Omit it from create and update requests. Supplying it returns HTTP 400.

Every POST and PATCH requires the exact allowed Origin. Health and login are public. Other than refresh, protected requests require `Authorization: Bearer <accessToken>` and protected writes also require `X-CSRF-Token`. The server derives the actor from the [HR session](architecture.md#session-and-security-boundary).

- `POST /api/auth/login` returns the HR profile, `csrfToken` and a 15-minute JWT in `accessToken`. The response sets a separate seven-day `__Host-salary_refresh` cookie.
- `POST /api/auth/refresh` takes the cookie and no body. It returns the same response shape with a new access token. Call it on reload or after a 401 and retry the original request once. Missing, expired and revoked cookies return 401.
- `GET /api/auth/me` returns the profile and CSRF token.
- `POST /api/auth/logout` revokes the session, invalidates its access tokens and expires the cookie.

All API routes share a limit of 300 requests per IP per minute, including allowed OPTIONS requests. Login also allows up to 40 requests per IP and 12 per normalized email in a 15-minute window. A 429 response contains the code `RATE_LIMITED` and a `Retry-After` header in seconds.

## Endpoint map

Paths below are relative to `http://localhost:3100/api`. [Application configuration](../apps/api/src/config/application.config.ts) mounts the feature routers.

| Feature | Operations |
| --- | --- |
| Availability | `GET /health` returns `{"status":"ok"}` |
| HR session | `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`, `POST /auth/logout` |
| Employee profiles | `GET /employees`, `POST /employees`, `GET /employees/{id}`, `PATCH /employees/{id}` |
| Salary | `PATCH /employees/{id}/salary`, `GET /employees/{id}/salary-history` |
| Reference lists | `GET /countries`, `GET /departments` |
| Dashboard | `GET /analytics/dashboard` |
| Analytics | `GET /analytics/revision-trends`, `GET /analytics/summary`, `GET /analytics/countries`, `GET /analytics/departments`, `GET /analytics/distribution` |

## Search and pagination

```http
GET /api/employees?country=IN&currency=INR&search=patel&sortBy=salaryMinor&sortOrder=desc&page=1&limit=25
```

- Combine filters with AND. Match search as a literal case-insensitive substring of name, employee code or email. The repository uses parameterized `strpos` expressions, so percent signs and underscores are literal.
- Default to ACTIVE on lists and reports. Use INACTIVE to inspect deactivated records. Direct detail and history requests still work for inactive employees.
- Salary ordering and inclusive min/max filters require one currency. Reject inverted ranges. Sort by the allowlisted field and direction, then by employee UUID ascending. History uses creation time descending then revision UUID descending.
- Page numbers start at 1. Page sizes are 10, 25 or 50. Count and page must use the same database snapshot. Empty results have totalPages 0. A page beyond the last returns an empty array with the requested page number. Reset to page 1 when filters change.

## Salary revision

Find an employee with `GET /api/employees?search=EMP-00382`. Use the returned UUID in the URL and the latest `version` as `expectedVersion`. The UUID and version below are illustrative.

```http
PATCH /api/employees/87718947-cf51-4ecc-99bf-ae312add0a29/salary
Content-Type: application/json
Origin: http://localhost:5173
Authorization: Bearer <accessToken from login>
X-CSRF-Token: <csrfToken from login>

{"expectedVersion":4,"newSalaryMinor":"180000000","reason":"Annual review"}
```

For an INR employee this requests 1,800,000 rupees. Amounts are canonical minor-unit strings. Reject signs, decimals, leading zeroes except "0", malformed values, unchanged amounts and blank reasons. Never accept an actor, currency or previous salary on this endpoint. A successful response includes the updated employee and revision ID. The [transaction rules](database.md#write-invariants) also apply to initial salary history.

A profile update requires the current version and at least one permitted profile field. Reject attempts to modify salary through this route. A stale write returns 409. Fetch the current record and let HR decide whether to resubmit.

## Currency-aware reporting

Reports share country, status, department and currency filters. Search, salary range and pagination are list-only. Each breakdown groups first by country or department, then by currency. Apply the [precision and empty-result policy](database.md#reporting-precision).

Example summary for two active INR salaries of 150,000,000 and 180,000,000 paise

```json
{
  "headcount": 2,
  "salaryByCurrency": [{
    "currency": "INR",
    "headcount": 2,
    "totalMinor": "330000000",
    "averageMinor": "165000000",
    "medianMinor": "165000000",
    "minMinor": "150000000",
    "maxMinor": "180000000"
  }]
}
```

Distribution requires exactly one currency. The table lists the lower bounds in annual **major** units. Return all bands in ascending order with minor-unit string boundaries and zero counts when empty. Each lower bound is inclusive. The next bound is exclusive and the last upper bound is null.

| Currency | Lower bounds |
| --- | --- |
| INR | 0, 500000, 1000000, 1500000, 2000000, 3000000 |
| USD, GBP or EUR individually | 0, 25000, 50000, 75000, 100000, 150000 |

## Errors

Return a stable code and a safe message, for example `{"code":"SALARY_VERSION_CONFLICT","message":"Another user saved changes. Refresh and review the new salary."}`. For duplicate emails and unchanged salary submissions, the response also includes an optional `field` value of `email` or `salary`. React uses this value to place the message below the relevant input. Never include stack traces, SQL or compensation details.

| HTTP status | Representative codes |
| --- | --- |
| 400 | INVALID_INPUT, SALARY_UNCHANGED |
| 401 | INVALID_CREDENTIALS, SESSION_REQUIRED |
| 403 | ACCESS_DENIED, INVALID_ORIGIN, INVALID_CSRF |
| 404 | EMPLOYEE_NOT_FOUND, NOT_FOUND |
| 409 | DUPLICATE_EMPLOYEE, PROFILE_VERSION_CONFLICT, SALARY_VERSION_CONFLICT |
| 429 | RATE_LIMITED |
| 500 | INTERNAL_ERROR |

## Workforce and salary reports

Dashboard accepts no filters. Headcounts and distinct departments include all employees. Payroll sums active annual salaries separately per currency. Recent activity lists the five latest revisions across all statuses.

Revision trends use the summary filters against current employee attributes. Counts include every revision, excluding initial salaries. The response covers the current UTC calendar month and the preceding eleven months in ascending order, including zero counts.
