import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.ts'
import { setup } from '../apps/api/db/migrate.ts'

test(
  'repeating setup preserves edits and creates no duplicate employees or revisions',
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const demo = await fixture()
    t.after(demo.close)
    await demo.signIn()
    const inactive = await demo.request('employees?status=INACTIVE')
    assert.equal(inactive.data.pagination.total, 100)
    assert.equal((await demo.request('analytics/summary?status=INACTIVE')).data.headcount, 100)
    const sample = inactive.data.data[0]
    assert.equal(sample.status, 'INACTIVE')
    const samplePath = 'employees/' + sample.id
    const reactivated = await demo.request(samplePath, 'PATCH', {
      expectedVersion: sample.version,
      status: 'ACTIVE',
    })
    assert.equal(reactivated.status, 200)

    const person = (await demo.request('employees?search=EMP-00001')).data.data[0]
    const path = 'employees/' + person.id
    assert.equal(
      (await demo.request(path, 'PATCH', { expectedVersion: 1, jobTitle: 'Team lead' })).status,
      200,
    )
    await setup(demo.db, '')
    assert.equal((await demo.signIn()).status, 200)
    assert.equal((await demo.request(samplePath)).data.status, 'ACTIVE')
    assert.equal((await demo.request(path)).data.jobTitle, 'Team lead')
    const counts = await demo.db
      .query(`SELECT count(*)::int AS total, count(DISTINCT e.id)::int AS employees,
 count(DISTINCT e.email)::int AS emails FROM employees e JOIN salary_revisions r
 ON r.employee_id=e.id AND r.kind='INITIAL' AND r.currency=e.currency AND r.new_salary_minor=e.salary_minor`)
    assert.deepEqual(counts.rows[0], { total: 10000, employees: 10000, emails: 10000 })
  },
)
