import type { z } from 'zod';

import type { filters, Metrics } from '../../../../../shared/contracts.ts';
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

  return { groups, distribution };
}

export type AnalyticsRepository = ReturnType<typeof analyticsRepository>;
