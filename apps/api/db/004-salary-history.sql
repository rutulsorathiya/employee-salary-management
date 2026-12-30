-- Give the example profile two revisions without overwriting existing HR edits.
WITH sample AS (
  SELECT e.id, e.salary_minor, e.currency, u.id AS actor,
         r.created_at AS started, now() AS reviewed
  FROM employees e
  JOIN salary_revisions r ON r.employee_id = e.id AND r.kind = 'INITIAL'
  JOIN users u ON u.email = 'hr@example.com'
  WHERE e.employee_code = 'EMP-00382' AND e.email = 'employee382@example.com'
    AND e.version = 1 AND e.currency = 'INR'
  FOR UPDATE OF e
), revisions AS (
  INSERT INTO salary_revisions (
    employee_id, employee_version, changed_by, reason, previous_salary_minor,
    new_salary_minor, currency, kind, created_at
  )
  SELECT s.id, change.version, s.actor, change.reason, change.previous_amount,
         change.new_amount, s.currency, 'REVISION', change.reviewed_at
  FROM sample s
  CROSS JOIN LATERAL (VALUES
    (2, 'Annual merit increase', s.salary_minor, 120000000, s.started + (s.reviewed - s.started) / 2),
    (3, 'Promotion to team lead', 120000000, 132000000, s.reviewed)
  ) AS change(version, reason, previous_amount, new_amount, reviewed_at)
  RETURNING employee_id, employee_version, new_salary_minor, created_at
)
UPDATE employees e
SET salary_minor = r.new_salary_minor, version = r.employee_version, updated_at = r.created_at
FROM revisions r
WHERE e.id = r.employee_id AND r.employee_version = 3;
