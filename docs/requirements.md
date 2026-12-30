# Employee Salary Management

## Purpose

HR managers can maintain employee records, track changes in annual pay and compare compensation within each currency. The application runs locally with a reproducible dataset of 10,000 synthetic employees.

## Employee directory

- Require HR authentication for all employee and salary data.
- Assign a permanent, unique employee ID when HR creates a profile. Store the name, work email, job title, department, country and employment status.
- Search by name, work email or employee ID. Filter by country, department, status and currency. Sort and paginate results on the server.
- Deactivate and reactivate employees without losing salary history.

## Salary history

- Record gross annual base pay in the employee's currency. Store exact integer minor units. Allow zero and reject negative amounts or excess decimal places.
- Record the starting salary and every revision together with its history entry. Require a reason for each revision and retain the previous amount, new amount, date and HR user.
- Apply revisions immediately. Keep profile updates separate from salary changes. Reject stale edits and duplicate work emails.

## Reporting

- Show headcount, total annual pay, average, median, minimum, maximum and salary distribution. Include active employees by default.
- Group monetary figures by currency. Require a single currency for salary sorting, range filters and distribution charts.
- For empty results, show zero headcount and total pay. Mark the remaining statistics as unavailable.

## Verification

- A fresh installation creates the reference data, demo login, employees and initial salary history. Repeating setup preserves existing records.
- HR can create, find and edit a profile, revise pay and verify the change in history and analytics. Signing out ends access to protected data.

## Scope limits

Payroll, taxes, bonuses, benefits, attendance, employee self-service, approval workflows, scheduled revisions and foreign exchange conversion are outside the scope of this application.
