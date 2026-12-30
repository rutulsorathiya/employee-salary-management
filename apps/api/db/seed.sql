WITH source AS (
 SELECT n, CASE WHEN n<=5000 THEN 'IN' WHEN n<=7500 THEN 'US' WHEN n<=9000 THEN 'GB' ELSE 'DE' END AS location,
 (ARRAY['Asha','Priya','Aarav','Mateo','David','Hana','Emma','Sofia','Leon','James','Tara','Iris','Nina','Noah','Arjun','Kai','Amara','Elena','Sam'])[1+n%19] AS first_name,
 (ARRAY['Patel','Chen','Baker','Taylor','Khan','Wilson','Kapoor','Lee','Perez','Kim','Shah','Singh','Scott','Singhal','Mehta','Fischer','Jones','Meyer','Davis','Ali','Adams','Park','Garcia'])[1+(n/19)%23] AS last_name,
 1+(n*37+n/7)%6 AS team
 FROM generate_series(1,10000) n
), employees_seed AS (
 INSERT INTO employees(employee_code,name,email,job_title,country,department_id,currency,salary_minor,created_at,updated_at)
 SELECT 'EMP-'||lpad(n::text,5,'0'),first_name||' '||chr(65+(n/437)%26)||'. '||last_name,
 'employee'||n||'@example.com',
 (CASE WHEN n%3=0 THEN 'Senior ' ELSE '' END)||
 (ARRAY['Software Engineer','Accountant','HR Partner','Operations Analyst','Product Manager','Account Executive'])[team],
 location,d.id,CASE location WHEN 'IN' THEN 'INR' WHEN 'US' THEN 'USD' WHEN 'GB' THEN 'GBP' ELSE 'EUR' END,
 (35000+((n*7919)%115000)) * CASE WHEN location='IN' THEN 1600 ELSE 100 END,
 CASE WHEN n=382 THEN now() - interval '18 months' ELSE now() END, now()
 FROM source JOIN departments d ON d.name=(ARRAY['Engineering','Finance','People','Operations','Product','Sales'])[team]
 RETURNING *
)

INSERT INTO salary_revisions(employee_id, employee_version, reason, new_salary_minor, currency, kind, created_at)
SELECT id,1,'Initial salary',salary_minor,currency,'INITIAL',created_at FROM employees_seed;
