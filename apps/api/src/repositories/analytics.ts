import type { z } from 'zod'
import type { filters, Summary, Metrics, Distribution } from '../../../../shared/contracts.ts'
import type { Db } from '../database.ts'
import { where } from './employees.ts'

type Filters = z.infer<typeof filters>
type Group = 'country' | 'departmentId' | 'overall'

export function analytics(db: Db) {
  async function groups(input: Filters, group: Group) {
    const { sql, args } = where(input)
    const field = { country: 'country', departmentId: 'department_id', overall: "'all'::text" }[
      group
    ]
    const result = await db.query<Metrics & { key: string }>(
      `
 WITH ranked AS (
 SELECT ${field} AS key,currency,salary_minor,
 row_number() OVER (PARTITION BY ${field},currency ORDER BY salary_minor,id) AS rn,
 count(*) OVER (PARTITION BY ${field},currency) AS n
 FROM employees ${sql}
 )
 SELECT key,currency,count(*)::int AS headcount,
 sum(salary_minor)::text AS "totalMinor",
 round(avg(salary_minor))::text AS "averageMinor",
 round(avg(salary_minor) FILTER(WHERE rn IN ((n+1)/2,(n+2)/2)))::text AS "medianMinor",
 min(salary_minor)::text AS "minMinor",max(salary_minor)::text AS "maxMinor"
 FROM ranked GROUP BY key,currency ORDER BY key,currency`,
      args,
    )
    const items = new Map<string, Summary>()
    for (const { key, ...metrics } of result.rows) {
      const summary: Summary = items.get(key) ?? { headcount: 0, salaryByCurrency: [] }
      summary.headcount += metrics.headcount
      summary.salaryByCurrency.push(metrics)
      items.set(key, summary)
    }
    return items
  }
  return {
    async summary(input: Filters): Promise<Summary> {
      const all = await groups(input, 'overall')
      return (
        all.get('all') ?? {
          headcount: 0,
          salaryByCurrency: input.currency
            ? [
                {
                  currency: input.currency,
                  headcount: 0,
                  totalMinor: '0',
                  minMinor: null,
                  maxMinor: null,
                  averageMinor: null,
                  medianMinor: null,
                },
              ]
            : [],
        }
      )
    },
    async breakdown(input: Filters, group: Exclude<Group, 'overall'>) {
      return Array.from(await groups(input, group), ([key, summary]) => ({ [group]: key, summary }))
    },
    async distribution(input: Filters & { currency: string }): Promise<Distribution> {
      const { sql, args } = where(input)
      const step = input.currency === 'INR' ? 50000000n : 2500000n
      const lower = [0n, 1n, 2n, 3n, 4n, 6n].map((n) => String(n * step))
      const results = await db.query<{ bucket: number; n: number }>(
        `SELECT width_bucket(salary_minor::bigint,$${args.length + 1}::bigint[]) AS bucket, count(*)::int AS n FROM employees ${sql} GROUP BY bucket`,
        [...args, lower],
      )
      const counts = new Map(results.rows.map((r) => [r.bucket, r.n]))
      return {
        currency: input.currency,
        bands: lower.map((value, i) => ({
          lowerInclusiveMinor: value,
          upperExclusiveMinor: lower[i + 1] ?? null,
          count: counts.get(i + 1) ?? 0,
        })),
      }
    },
  }
}
