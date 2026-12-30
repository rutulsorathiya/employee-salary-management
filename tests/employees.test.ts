import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.ts'
test(
  'page, create, edit and deactivate without losing history',
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const f = await fixture()
    t.after(f.close)
    await f.signIn()
    const { request } = f
    const missing = 'employees/00000000-0000-4000-8000-000000000001'
    assert.equal((await request('employees/invalid/salary-history')).status, 400)
    assert.equal((await request(missing + '/salary-history?page=0')).status, 400)
    const history = await request(missing + '/salary-history')
    assert.equal(history.status, 404)
    assert.equal(history.data.code, 'EMPLOYEE_NOT_FOUND')
    const list = await request('employees')
    assert.equal(list.status, 200)
    assert.equal(list.data.pagination.total, 10000)
    assert.equal(list.data.data.length, 25)
    assert.equal((await request('employees?sortBy=salaryMinor')).status, 400)
    const malformed = await request('employees?currency=INR&minSalaryMinor=1.5&maxSalaryMinor=300')
    assert.equal(malformed.status, 400)
    assert.equal(malformed.data.code, 'INVALID_INPUT')
    const departmentId = (await request('departments')).data[0].id
    const input = {
      name: 'Éva 林',
      email: 'EVA@example.com',
      employeeCode: 'HR-20001',
      jobTitle: 'Director',
      departmentId,
      country: 'DE',
      currency: 'EUR',
      salaryMinor: '0',
    }
    const created = await request('employees', 'POST', input)
    assert.equal(created.status, 201)
    assert.equal(created.data.email, 'eva@example.com')
    const filtered = await request('employees?search=%20hr-20001%20&page=1&limit=10')
    assert.equal(filtered.status, 200)
    assert.deepEqual(filtered.data.pagination, { page: 1, limit: 10, total: 1, totalPages: 1 })
    assert.equal(filtered.data.data[0].id, created.data.id)
    const duplicateEmail = await request('employees', 'POST', {
      ...input,
      email: 'eva@example.com',
      employeeCode: 'X',
    })
    assert.equal(duplicateEmail.status, 409)
    assert.equal(duplicateEmail.data.field, 'email')
    const duplicateCode = await request('employees', 'POST', {
      ...input,
      email: 'second@example.com',
    })
    assert.equal(duplicateCode.status, 409)
    assert.equal(duplicateCode.data.field, 'employeeCode')
    const path = 'employees/' + created.data.id
    assert.equal((await request('employees?search=hr-20001')).data.data[0].name, input.name)
    assert.equal(
      (await request(path, 'PATCH', { expectedVersion: 1, salaryMinor: '1' })).status,
      400,
    )
    assert.equal(
      (await request(path, 'PATCH', { expectedVersion: 1, status: 'INACTIVE' })).data.version,
      2,
    )
    assert.equal(
      (await request(path, 'PATCH', { expectedVersion: 1, status: 'ACTIVE' })).status,
      409,
    )
    assert.equal((await request('employees?search=hr-20001')).data.pagination.total, 0)
    assert.equal((await request(path + '/salary-history')).data.data[0].kind, 'INITIAL')
  },
)
