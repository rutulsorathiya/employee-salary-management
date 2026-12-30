import test from 'node:test'
import assert from 'node:assert/strict'
import type { Revision } from '../shared/contracts.ts'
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
    const aarav = (await demo.request('employees?search=EMP-00382')).data.data[0]
    assert.equal(aarav.name, 'Aarav A. Adams')
    assert.equal(aarav.salaryMinor, '132000000')
    assert.equal(aarav.version, 3)
    const entries = (await demo.request('employees/' + aarav.id + '/salary-history')).data.data
    assert.deepEqual(
      entries.map((row: Revision) => [
        row.employeeVersion,
        row.previousSalaryMinor,
        row.newSalaryMinor,
      ]),
      [
        [3, '120000000', '132000000'],
        [2, '112092800', '120000000'],
        [1, null, '112092800'],
      ],
    )
    assert.ok(
      entries[0].createdAt > entries[1].createdAt && entries[1].createdAt > entries[2].createdAt,
    )
    const counts = await demo.db
      .query(`SELECT count(*)::int AS total, count(DISTINCT e.id)::int AS employees,
 count(DISTINCT e.email)::int AS emails FROM employees e JOIN salary_revisions r
 ON r.employee_id=e.id AND r.kind='INITIAL' AND r.currency=e.currency
 WHERE e.salary_minor = (SELECT new_salary_minor FROM salary_revisions
   WHERE employee_id=e.id ORDER BY employee_version DESC LIMIT 1)`)
    assert.deepEqual(counts.rows[0], { total: 10000, employees: 10000, emails: 10000 })
  },
)
