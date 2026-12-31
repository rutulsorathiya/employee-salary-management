import type { z } from 'zod';

import type { Dashboard, RevisionMonth, filters, Metrics } from '../../../../../shared/contracts.ts';
import type { Db } from '../../db-connections/postgres.connection.ts';
import { employeeWhere } from '../employee/employee.queries.ts';

type Filters = z.infer<typeof filters>;
export type AnalyticsGroup = 'country' | 'departmentId' | 'overall';

export function analyticsRepository(db: Db) {
  async function groups(input: Filters, group: AnalyticsGroup) {
    const { sql, args } = employeeWhere(input);
    const field = { country: 'country', departmentId: 'department_id', overall: "'all'::text" }[group];

    const result = await db.query<Metrics & { key: string }>(
      `WITH ranked AS (
         SELECT ${field} AS key, currency, salary_minor,
                row_number() OVER (PARTITION BY ${field}, currency ORDER BY salary_minor, id) AS rn,
                count(*) OVER (PARTITION BY ${field}, currency) AS n
         FROM employees ${sql}
       )
       SELECT key, currency, count(*)::int AS headcount,
              sum(salary_minor)::text AS "totalMinor",
              round(avg(salary_minor))::text AS "averageMinor",
              round(avg(salary_minor) FILTER (WHERE rn IN ((n+1)/2, (n+2)/2)))::text AS "medianMinor",
              min(salary_minor)::text AS "minMinor",
              max(salary_minor)::text AS "maxMinor"
       FROM ranked
       GROUP BY key, currency
       ORDER BY key, currency`,
      args,
    );

    return result.rows;
  }

  async function distribution(input: Filters, lower: string[]) {
    const { sql, args } = employeeWhere(input);

    const results = await db.query<{ bucket: number; n: number }>(
      `SELECT width_bucket(salary_minor::bigint,$${args.length + 1}::bigint[]) AS bucket,
              count(*)::int AS n
       FROM employees ${sql}
       GROUP BY bucket`,
      [...args, lower],
    );

    return new Map(results.rows.map((r) => [r.bucket, r.n]));
  }

  async function dashboard() {
    const result = await db.query<Dashboard>(`
      SELECT count(*) FILTER (WHERE status='ACTIVE')::int AS active,
             count(*) FILTER (WHERE status='INACTIVE')::int AS inactive,
             count(DISTINCT department_id)::int AS departments,
             ARRAY(SELECT row_to_json(c) FROM (
               SELECT countries.name, count(*)::int AS count
               FROM employees JOIN countries ON countries.code=employees.country
               GROUP BY countries.name ORDER BY count DESC, countries.name
             ) c) AS countries,
             ARRAY(SELECT row_to_json(p) FROM (
               SELECT currency, sum(salary_minor)::text AS "totalMinor"
               FROM employees WHERE status='ACTIVE'
               GROUP BY currency ORDER BY currency
             ) p) AS payroll,
             ARRAY(SELECT row_to_json(r) FROM (
               SELECT s.id, e.id AS "employeeId", e.name, s.reason, s.created_at AS "createdAt",
                      s.currency, s.previous_salary_minor::text AS "previousSalaryMinor",
                      s.new_salary_minor::text AS "newSalaryMinor"
               FROM salary_revisions s JOIN employees e ON e.id=s.employee_id
               WHERE s.kind='REVISION'
               ORDER BY s.created_at DESC, s.id DESC LIMIT 5
             ) r) AS recent
      FROM employees`);

    return result.rows[0];
  }

  async function revisionTrends(input: Filters) {
    const { sql, args } = employeeWhere(input);

    const result = await db.query<RevisionMonth>(
      `WITH period AS (
         SELECT date_trunc('month', now() AT TIME ZONE 'UTC') AS current_month
       ), changes AS (
         SELECT date_trunc('month', r.created_at AT TIME ZONE 'UTC') AS month, count(*)::int AS n
         FROM salary_revisions r JOIN (SELECT id FROM employees ${sql}) e ON e.id=r.employee_id
         CROSS JOIN period
         WHERE r.kind='REVISION'
           AND r.created_at >= (current_month - interval '11 months') AT TIME ZONE 'UTC'
         GROUP BY 1
       )
       SELECT to_char(m.month,'YYYY-MM') AS month, coalesce(changes.n,0) AS count
       FROM period CROSS JOIN generate_series(current_month - interval '11 months',
         current_month, interval '1 month') AS m(month)
       LEFT JOIN changes USING (month)
       ORDER BY m.month`,
      args,
    );

    return result.rows;
  }

  return { groups, distribution, dashboard, revisionTrends };
}

export type AnalyticsRepository = ReturnType<typeof analyticsRepository>;
