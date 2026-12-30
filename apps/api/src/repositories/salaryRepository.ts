import type { Employee } from '../../../../shared/contracts.ts'
import { transaction, type Db } from '../database.ts'
import { columns, findEmployee } from './employeeQueries.ts'

type SalaryTransaction = {
  find(id: string): Promise<Employee | undefined>
  update(id: string, expectedVersion: number, amount: string): Promise<Employee | undefined>
  record(before: Employee, after: Employee, actor: string, reason: string): Promise<string>
}

export function salaryRepository(pool: Db) {
  return {
    withTransaction<T>(work: (tx: SalaryTransaction) => Promise<T>) {
      return transaction(pool, (db) =>
        work({
          find: (id) => findEmployee(db, id),
          async update(id, expectedVersion, amount) {
            const result = await db.query<Employee>(
              `UPDATE employees SET salary_minor=$1, version=version+1, updated_at=now()
             WHERE id=$2 AND version=$3 RETURNING ${columns}`,
              [amount, id, expectedVersion],
            )
            return result.rows[0]
          },
          async record(before, after, actor, reason) {
            const result = await db.query<{ id: string }>(
              `INSERT INTO salary_revisions
               (employee_id, employee_version, kind, changed_by, reason, currency,
                previous_salary_minor, new_salary_minor)
             VALUES ($1, $2, 'REVISION', $3, $4, $5, $6, $7) RETURNING id`,
              [
                before.id,
                after.version,
                actor,
                reason,
                before.currency,
                before.salaryMinor,
                after.salaryMinor,
              ],
            )
            return result.rows[0].id
          },
        }),
      )
    },
  }
}

export type SalaryRepository = ReturnType<typeof salaryRepository>
