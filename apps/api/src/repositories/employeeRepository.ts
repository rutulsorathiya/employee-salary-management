import type { z } from 'zod'
import type {
  Employee,
  Revision,
  Page,
  createEmployee,
  profile,
  pagination,
  employeeQuery,
} from '../../../../shared/contracts.ts'
import { transaction, type Db } from '../database.ts'
import { columns, employeeWhere, findEmployee } from './employeeQueries.ts'

async function paginate<T>(
  pool: Db,
  source: string,
  select: string,
  order: string,
  args: string[],
  { page, limit }: z.infer<typeof pagination>,
): Promise<Page<T>> {
  return transaction(pool, async (db) => {
    await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY')
    const total = (await db.query('SELECT count(*)::int AS n ' + source, args)).rows[0].n
    const sql = `SELECT ${select} ${source} ORDER BY ${order} LIMIT $${args.length + 1} OFFSET $${args.length + 2}`
    const data = (await db.query(sql, [...args, limit, (page - 1) * limit])).rows as T[]
    return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }
  })
}

export function employeeRepository(pool: Db) {
  return {
    find: (id: string) => findEmployee(pool, id),
    list(q: z.infer<typeof employeeQuery>) {
      const { sql, args } = employeeWhere(q)
      const field = { name: 'name', employeeCode: 'employee_code', salaryMinor: 'salary_minor' }[
        q.sortBy
      ]
      return paginate<Employee>(
        pool,
        'FROM employees' + sql,
        columns,
        field + (q.sortOrder === 'asc' ? ' ASC' : ' DESC') + ',id',
        args,
        q,
      )
    },
    history(id: string, q: z.infer<typeof pagination>) {
      return paginate<Revision>(
        pool,
        'FROM salary_revisions WHERE employee_id=$1',
        `id, employee_id AS "employeeId", employee_version AS "employeeVersion",
         changed_by AS "changedBy", currency, kind, reason,
         previous_salary_minor AS "previousSalaryMinor", new_salary_minor AS "newSalaryMinor",
         created_at AS "createdAt"`,
        'created_at DESC,id DESC',
        [id],
        q,
      )
    },
    create(input: z.infer<typeof createEmployee>, actor: string) {
      return transaction(pool, async (db) => {
        const employee = (
          await db.query<Employee>(
            `INSERT INTO employees
               (name, email, employee_code, job_title, country, department_id, currency, salary_minor)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING ${columns}`,
            [
              input.name,
              input.email,
              input.employeeCode,
              input.jobTitle,
              input.country,
              input.departmentId,
              input.currency,
              input.salaryMinor,
            ],
          )
        ).rows[0]
        await db.query(
          `INSERT INTO salary_revisions
             (employee_id, employee_version, new_salary_minor, currency, kind, reason, changed_by)
           VALUES ($1, 1, $2, $3, 'INITIAL', 'Initial salary', $4)`,
          [employee.id, employee.salaryMinor, employee.currency, actor],
        )
        return employee
      })
    },
    async update(id: string, input: z.infer<typeof profile>): Promise<Employee | undefined> {
      const result = await pool.query<Employee>(
        `UPDATE employees SET
           name = coalesce($3, name),
           email = coalesce($4, email),
           job_title = coalesce($5, job_title),
           country = coalesce($6, country),
           department_id = coalesce($7, department_id),
           status = coalesce($8, status),
           version = version + 1,
           updated_at = now()
         WHERE id = $1 AND version = $2
         RETURNING ${columns}`,
        [
          id,
          input.expectedVersion,
          input.name,
          input.email,
          input.jobTitle,
          input.country,
          input.departmentId,
          input.status,
        ],
      )
      return result.rows[0]
    },
  }
}

export type EmployeeRepository = ReturnType<typeof employeeRepository>
