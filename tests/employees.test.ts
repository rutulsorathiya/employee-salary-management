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
    assert.equal(list.data.pagination.total, 9900)
    assert.equal(list.data.data.length, 25)
    assert.equal((await request('employees?sortBy=salaryMinor')).status, 400)
    const malformed = await request('employees?currency=INR&minSalaryMinor=1.5&maxSalaryMinor=300')
    assert.equal(malformed.status, 400)
    assert.equal(malformed.data.code, 'INVALID_INPUT')
    const departmentId = (await request('departments')).data[0].id
    const input = {
      name: 'Éva 林',
      email: 'EVA@example.com',
      jobTitle: 'Director',
      departmentId,
      country: 'DE',
      currency: 'EUR',
      salaryMinor: '0',
    }
    const created = await request('employees', 'POST', input)
    assert.equal(created.status, 201)
    assert.equal(created.data.email, 'eva@example.com')
    assert.equal(created.data.employeeCode, 'EMP-10001')
    const filtered = await request('employees?search=%20emp-10001%20&page=1&limit=10')
    assert.equal(filtered.status, 200)
    assert.deepEqual(filtered.data.pagination, { page: 1, limit: 10, total: 1, totalPages: 1 })
    assert.equal(filtered.data.data[0].id, created.data.id)
    const duplicateEmail = await request('employees', 'POST', {
      ...input,
      email: 'eva@example.com',
    })
    assert.equal(duplicateEmail.status, 409)
    assert.equal(duplicateEmail.data.field, 'email')
    const suppliedId = await request('employees', 'POST', {
      ...input,
      email: 'second@example.com',
      employeeCode: 'CUSTOM',
    })
    assert.equal(suppliedId.status, 400)

    const parallel = await Promise.all(
      ['one', 'two'].map((email) =>
        request('employees', 'POST', { ...input, email: email + '@example.com' }),
      ),
    )
    assert.deepEqual(
      parallel.map((r) => r.status),
      [201, 201],
    )
    assert.equal(new Set(parallel.map((r) => r.data.employeeCode)).size, 2)
    const pk = await f.db.query(
      "SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid='employees'::regclass AND contype='p'",
    )
    assert.equal(pk.rows[0].definition, 'PRIMARY KEY (employee_code)')

    const path = 'employees/' + created.data.id
    assert.equal((await request('employees?search=emp-10001')).data.data[0].name, input.name)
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
    assert.equal((await request('employees?search=emp-10001')).data.pagination.total, 0)
    assert.equal((await request(path + '/salary-history')).data.data[0].kind, 'INITIAL')

    await f.db.query(
      "ALTER TABLE salary_revisions ADD CONSTRAINT reject_initial CHECK (kind <> 'INITIAL') NOT VALID",
    )
    const failed = await request('employees', 'POST', { ...input, email: 'rollback@example.com' })
    assert.equal(failed.status, 500)
    assert.equal(
      (await request('employees?search=rollback%40example.com')).data.pagination.total,
      0,
    )
  },
)
