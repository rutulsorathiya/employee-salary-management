import assert from 'node:assert/strict'
import test from 'node:test'
import { ZodError } from 'zod'
import {
  parseNewEmployee,
  parseProfile,
  parseRevision,
} from '../apps/web/src/schemas/employeeForms.ts'

const fields = {
  name: '  Demo Employee ',
  email: 'Demo@Example.com',
  country: 'IN',
  jobTitle: 'Engineer',
  departmentId: '01234567-89ab-4cde-8123-0123456789ab',
}

test('new employee form normalizes profile fields and converts annual pay exactly once', () => {
  const input = { ...fields, employeeCode: 'e-1', currency: 'INR', salaryMinor: '123456.07' }
  const result = parseNewEmployee(input)
  assert.equal(result.salaryMinor, '12345607')
  assert.equal(result.employeeCode, 'E-1')
  assert.equal(result.name, 'Demo Employee')
  assert.equal(result.email, 'demo@example.com')
  assert.throws(() => parseNewEmployee({ ...input, salaryMinor: '1.234' }))
})

test('profile form includes the loaded version and rejects salary edits', () => {
  assert.equal(parseProfile(fields, 3).expectedVersion, 3)
  assert.throws(() => parseProfile({ ...fields, salaryMinor: '123' }, 3))
})

test('salary revision form requires a reason and sends exact pay with the loaded version', () => {
  const form = new FormData()
  form.set('salary', '0.09')
  assert.throws(() => parseRevision(form, 5))
  form.set('reason', '  Review  ')
  assert.deepEqual(parseRevision(form, 5), {
    expectedVersion: 5,
    newSalaryMinor: '9',
    reason: 'Review',
  })
})

test('employee form reports salary and profile errors together', () => {
  assert.throws(
    () =>
      parseNewEmployee({
        ...fields,
        name: '',
        email: 'bad',
        salaryMinor: '-1',
        employeeCode: '',
        currency: '',
      }),
    (error) => {
      assert.ok(error instanceof ZodError)
      assert.deepEqual(error.issues.map((issue) => issue.path[0]).sort(), [
        'currency',
        'email',
        'employeeCode',
        'name',
        'salaryMinor',
      ])
      return true
    },
  )
})
