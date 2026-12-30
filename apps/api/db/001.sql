CREATE TABLE countries(code text PRIMARY KEY CHECK(code ~ '^[A-Z]{2}$'), name text UNIQUE NOT NULL);

CREATE TABLE departments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text UNIQUE NOT NULL);

CREATE TABLE users(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL, name text NOT NULL,
 password_hash text NOT NULL, role text NOT NULL DEFAULT 'HR' CHECK(role='HR'));

CREATE TABLE sessions(
 token_digest text PRIMARY KEY, user_id uuid NOT NULL REFERENCES users,
 csrf_token text NOT NULL, expires_at timestamptz NOT NULL);
CREATE INDEX session_expiry ON sessions(expires_at);

CREATE DOMAIN annual_pay AS bigint CHECK(VALUE BETWEEN 0 AND 99999999999);
CREATE DOMAIN currency_code AS text CHECK(VALUE IN ('USD','EUR','INR','GBP'));

CREATE TABLE employees(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_code text NOT NULL UNIQUE CHECK(employee_code ~ '^[A-Z0-9-]{1,32}$'),
 name text NOT NULL, email text NOT NULL UNIQUE CHECK(email=lower(email)), job_title text NOT NULL,
 department_id uuid NOT NULL REFERENCES departments,country text NOT NULL REFERENCES countries,
 status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','INACTIVE')),
 salary_minor annual_pay NOT NULL,currency currency_code NOT NULL,version integer NOT NULL DEFAULT 1 CHECK(version>0),
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX employee_list ON employees(status,name,id);
CREATE INDEX employee_filters ON employees(currency,country,department_id);

CREATE TABLE salary_revisions(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), employee_id uuid NOT NULL REFERENCES employees,
 employee_version int NOT NULL, changed_by uuid REFERENCES users, reason text NOT NULL CHECK(length(trim(reason))>0),
 previous_salary_minor annual_pay, new_salary_minor annual_pay NOT NULL, currency currency_code NOT NULL,
 kind text NOT NULL,created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(employee_id, employee_version),
 CHECK((kind='INITIAL' AND employee_version=1 AND previous_salary_minor IS NULL)
 OR (kind='REVISION' AND employee_version>1 AND changed_by IS NOT NULL AND previous_salary_minor IS NOT NULL AND previous_salary_minor<>new_salary_minor)));

INSERT INTO countries VALUES ('IN','India'),('GB','United Kingdom'),('US','United States'),('DE','Germany');
INSERT INTO departments(name) VALUES ('Engineering'),('Finance'),('People'),('Operations'),('Product'),('Sales');
