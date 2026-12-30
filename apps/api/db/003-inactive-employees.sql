-- Only update untouched demo profiles. Leave HR edits and salary history intact.
UPDATE employees
SET status = 'INACTIVE', version = version + 1, updated_at = now()
FROM generate_series(100, 10000, 100) AS sample(n)
WHERE employee_code = 'EMP-' || lpad(sample.n::text, 5, '0')
  AND email = 'employee' || sample.n || '@example.com'
  AND status = 'ACTIVE'
  AND version = 1;
