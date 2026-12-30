-- Keep existing UUID links and salary history intact while changing the primary key.
ALTER TABLE salary_revisions DROP CONSTRAINT salary_revisions_employee_id_fkey;

ALTER TABLE employees
  DROP CONSTRAINT employees_pkey,
  DROP CONSTRAINT employees_employee_code_key;

ALTER TABLE employees
  ALTER COLUMN id SET NOT NULL,
  ADD CONSTRAINT employees_id_key UNIQUE (id),
  ADD CONSTRAINT employees_pkey PRIMARY KEY (employee_code);

ALTER TABLE salary_revisions
  ADD CONSTRAINT salary_revisions_employee_id_fkey
  FOREIGN KEY (employee_id) REFERENCES employees (id);

-- The original seed reserves EMP-00001 through EMP-10000.
CREATE SEQUENCE employee_code_seq OWNED BY employees.employee_code;

SELECT setval(
  'employee_code_seq',
  GREATEST(10000, MAX(substring(employee_code FROM '^EMP-([1-9][0-9]{4,17})$')::bigint))
)
FROM employees;

ALTER TABLE employees
  ALTER COLUMN employee_code SET DEFAULT 'EMP-' || nextval('employee_code_seq');
