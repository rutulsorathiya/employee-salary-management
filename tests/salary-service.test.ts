import assert from 'node:assert/strict'
import test from 'node:test'
import { salaryService } from '../apps/api/src/components/salary/salary.service.ts'
import type { Employee } from '../shared/contracts.ts'

const before: Employee = {
  id: 'emp-1',
  employeeCode: 'E1',
  email: 'employee@example.org',
  name: 'Employee',
  country: 'IN',
  departmentId: 'dep-1',
  jobTitle: 'Engineer',
  status: 'ACTIVE',
  salaryMinor: '12500',
  currency: 'INR',
  version: 2,
}
const input = { expectedVersion: 2, newSalaryMinor: '13000', reason: 'Review' }

test('salary service rejects missing, stale and unchanged records before a write', async () => {
  for (const [employee, code] of [
    [undefined, 'EMPLOYEE_NOT_FOUND'],
    [{ ...before, version: 3 }, 'SALARY_VERSION_CONFLICT'],
    [{ ...before, salaryMinor: input.newSalaryMinor }, 'SALARY_UNCHANGED'],
  ] as const) {
    const service = salaryService({
      history: async () => assert.fail('unexpected history lookup'),
      withTransaction: async (work) =>
        work({
          find: async () => employee,
          update: async () => assert.fail('unexpected update'),
          record: async () => assert.fail('unexpected history write'),
        }),
    })
    await assert.rejects(service.revise(before.id, input, 'actor'), { code })
  }
})

test('salary service skips the history write when a concurrent update wins', async () => {
  const service = salaryService({
    history: async () => assert.fail('unexpected history lookup'),
    withTransaction: async (work) =>
      work({
        find: async () => before,
        update: async () => undefined,
        record: async () => assert.fail('unexpected history write'),
      }),
  })
  await assert.rejects(service.revise(before.id, input, 'actor'), {
    code: 'SALARY_VERSION_CONFLICT',
  })
})
