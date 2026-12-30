import type { z } from 'zod'
import type { Employee, revision } from '../../../../shared/contracts.ts'
import { transaction, type Db } from '../database.ts'
import { columns, missing } from './employees.ts'
import { Failure } from '../errors.ts'

function stale() {
  return new Failure(
    409,
    'SALARY_VERSION_CONFLICT',
    'Another user saved changes. Refresh and review the new salary.',
  )
}
export function reviseSalary(pool: Db, id: string, input: z.infer<typeof revision>, actor: string) {
  return transaction(pool, async (db) => {
    const before = (
      await db.query<Employee>('SELECT ' + columns + ' FROM employees WHERE id=$1', [id])
    ).rows[0]
    if (!before) throw missing()
    if (before.version !== input.expectedVersion) throw stale()
    if (before.salaryMinor === input.newSalaryMinor)
      throw new Failure(400, 'SALARY_UNCHANGED', 'Enter a different salary.')
    const employee = (
      await db.query<Employee>(
        `UPDATE employees SET salary_minor=$1,version=version+1,updated_at=now()
 WHERE id=$2 AND version=$3 RETURNING ${columns}`,
        [input.newSalaryMinor, id, input.expectedVersion],
      )
    ).rows[0]
    if (!employee) throw stale()
    const change = await db.query(
      `INSERT INTO salary_revisions(employee_id,employee_version,kind,changed_by,reason,currency,previous_salary_minor,new_salary_minor)
 VALUES($1,$2,'REVISION',$3,$4,$5,$6,$7) RETURNING id`,
      [
        id,
        employee.version,
        actor,
        input.reason,
        before.currency,
        before.salaryMinor,
        employee.salaryMinor,
      ],
    )
    return { employee, revisionId: change.rows[0].id }
  })
}
