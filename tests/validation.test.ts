import { test } from 'node:test'
import assert from 'node:assert/strict'
import { amount, employeeQuery, profile, revision, toMinor } from '../shared/contracts.ts'

test('salary minor units are exact and bounded', () => {
  for (const value of ['0', '1', '99999999999']) assert(amount.safeParse(value).success)
  for (const value of [1, '-1', '1.00', '01', '100000000000', '1e5'])
    assert(!amount.safeParse(value).success)
  assert.equal(toMinor('0.09'), '9')
  assert.equal(toMinor('999999999.99'), '99999999999')
  assert.throws(() => toMinor('4.111'))
})
test('profile updates cannot rewrite salary or identity', () => {
  for (const field of ['salaryMinor', 'employeeCode', 'currency'])
    assert(!profile.safeParse({ expectedVersion: 2, name: 'Jo', [field]: '1' }).success)
  assert(!profile.safeParse({ expectedVersion: 1 }).success)
  assert(profile.safeParse({ expectedVersion: 2, status: 'INACTIVE' }).success)
})
test('require a reason, version and canonical amounts', () => {
  const valid = { expectedVersion: 1, newSalaryMinor: '0', reason: 'unpaid leave' }
  assert(revision.safeParse(valid).success)
  for (const bad of [
    { reason: '  ' },
    { expectedVersion: 0 },
    { changedBy: 'fake' },
    { newSalaryMinor: '-1' },
  ])
    assert(!revision.safeParse({ ...valid, ...bad }).success)
})
test('reject incomparable ranges, repeated keys, bad pagination and sort fields', () => {
  for (const query of [
    { page: '0' },
    { search: ['a', 'b'] },
    { limit: '10000' },
    { sortBy: 'salaryMinor' },
    { minSalaryMinor: '0' },
    { sortBy: 'id desc' },
    { currency: 'GBP', minSalaryMinor: '3', maxSalaryMinor: '2' },
    { currency: 'USD', minSalaryMinor: '1.25', maxSalaryMinor: '200' },
    { currency: 'USD', minSalaryMinor: '100', maxSalaryMinor: 'invalid' },
  ])
    assert(!employeeQuery.safeParse(query).success)
  assert.equal(employeeQuery.parse({}).limit, 25)
})
