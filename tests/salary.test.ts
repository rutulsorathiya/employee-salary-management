import { fixture } from './fixture.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
test(
  'atomic salary changes, stale edits and rollback',
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const f = await fixture()
    t.after(f.close)
    const actor = (await f.signIn()).data
    const employee = (await f.request('employees?search=emp-00001')).data.data[0]
    const path = 'employees/' + employee.id
    const save = (newSalaryMinor: string, expectedVersion = 1) =>
      f.request(path + '/salary', 'PATCH', {
        expectedVersion,
        newSalaryMinor,
        reason: 'Annual review',
      })
    assert.equal((await save(employee.salaryMinor)).status, 400)
    const results = await Promise.all([save('100'), save('200')])
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
    const history = (await f.request(path + '/salary-history')).data.data
    assert.equal(history.length, 2)
    assert.equal(history[0].changedBy, actor.id)
    assert.equal(history[0].previousSalaryMinor, employee.salaryMinor)
    assert.equal(
      history[0].newSalaryMinor,
      results.find((r) => r.status === 200)?.data.employee.salaryMinor,
    )
    await f.db.query(
      'ALTER TABLE salary_revisions ADD CONSTRAINT simulate_failure CHECK (new_salary_minor<>333) NOT VALID',
    )
    assert.equal((await save('333', 2)).status, 500)
    const after = (await f.request(path)).data
    assert.equal(after.version, 2)
    assert.equal(after.salaryMinor, history[0].newSalaryMinor)
    assert.equal((await f.request(path + '/salary-history')).data.pagination.total, 2)
  },
)
