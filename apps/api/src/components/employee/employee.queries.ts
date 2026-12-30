import type { z } from 'zod';

import type { Employee, employeeQuery, filters } from '../../../../../shared/contracts.ts';
import type { Db } from '../../db-connections/postgres.connection.ts';

export const columns = `id, name, email, employee_code AS "employeeCode",
  job_title AS "jobTitle", department_id AS "departmentId", country, status, currency,
  salary_minor AS "salaryMinor", version`;

export async function findEmployee(db: Pick<Db, 'query'>, id: string): Promise<Employee | undefined> {
  const result = await db.query<Employee>('SELECT ' + columns + ' FROM employees WHERE id=$1', [id]);

  return result.rows[0];
}

type Criteria = z.infer<typeof filters> & Partial<z.infer<typeof employeeQuery>>;

export function employeeWhere(q: Criteria) {
  const args: string[] = [q.status];
  const clauses = ['status=$1'];

  function filter(condition: string, value?: string) {
    if (value !== undefined) clauses.push(condition.replaceAll('?', '$' + args.push(value)));
  }

  filter('country=?', q.country);
  filter('department_id=?', q.departmentId);
  filter('currency=?', q.currency);
  filter('salary_minor>=?', q.minSalaryMinor);
  filter('salary_minor<=?', q.maxSalaryMinor);
  filter(
    '(strpos(lower(name),lower(?))>0 OR strpos(lower(email),lower(?))>0 OR strpos(lower(employee_code),lower(?))>0)',
    q.search,
  );

  return { sql: ' WHERE ' + clauses.join(' AND '), args };
}
