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

## Dashboard

- Count all employees by status and country. Count departments and countries represented in the workforce. Link status counts to the filtered directory.
- Show active annual payroll separately for each currency. Open a currency in Analytics. Provide shortcuts to add and manage employees.
- List the five latest revisions across all statuses, with links to employee profiles. Exclude starting salaries.

## Analytics

- Filter by country, department, status and currency. Default to active employees. Show department headcount and compare annual pay by country and department.
- Report total, average, median, minimum and maximum within each currency. Require one currency for salary bands, salary sorting and range filters.
- Count revisions by UTC month for the current month and previous eleven months. Apply filters to current profiles. Include zero-count months and exclude starting salaries.
- Show a no-match message for empty results. For a selected currency, the API returns zero headcount and total with null statistics.

## Verification

- A fresh installation creates the reference data, demo login, employees and initial salary history. Repeating setup preserves existing records.
- HR can create, find and edit a profile, revise pay and verify the change in history and analytics. Signing out ends access to protected data.

## Scope limits

Payroll processing, taxes, bonuses, benefits, attendance, employee self-service, approval workflows, scheduled revisions and foreign exchange conversion are outside the scope of this application.
