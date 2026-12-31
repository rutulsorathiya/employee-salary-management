import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.ts'
test(
  'exact median, per-currency totals, empty groups and distribution boundaries',
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const f = await fixture()
    t.after(f.close)
    await f.signIn()
    const dashboard = (await f.request('analytics/dashboard')).data
    assert.equal(dashboard.active, 9900)
    assert.equal(dashboard.inactive, 100)
    assert.equal(dashboard.payroll.length, 4)
    assert.equal(dashboard.countries.length, 4)
    assert.equal(dashboard.recent.length, 2)
    assert.equal(dashboard.recent[0].reason, 'Promotion to team lead')
    for (const currency of ['INR', 'USD']) {
      const months = (await f.request('analytics/revision-trends?currency=' + currency)).data
      assert.equal(months.length, 12)
      assert.equal(
        months.reduce((sum: number, row: { count: number }) => sum + row.count, 0),
        currency === 'INR' ? 2 : 0,
      )
    }

    const dep = (await f.db.query("INSERT INTO departments(name) VALUES('Fixture') RETURNING id"))
      .rows[0].id
    const query = '?departmentId=' + dep
    const summary = async (extra = '') =>
      (await f.request('analytics/summary' + query + extra)).data
    const empty = await summary('&currency=USD')
    assert.equal(empty.headcount, 0)
    assert.equal(empty.salaryByCurrency[0].medianMinor, null)
    for (const [i, n] of ['0', '1', '2', '5', '100', '900'].entries()) {
      const r = await f.request('employees', 'POST', {
        email: 'f' + i + '@example.org',
        name: 'Test',
        country: 'IN',
        departmentId: dep,
        jobTitle: 'Test',
        currency: i === 4 ? 'INR' : 'USD',
        salaryMinor: n,
      })
      if (i === 5)
        await f.request('employees/' + r.data.id, 'PATCH', {
          expectedVersion: 1,
          status: 'INACTIVE',
        })
    }
    assert.deepEqual(await summary(), {
      headcount: 5,
      salaryByCurrency: [
        {
          currency: 'INR',
          headcount: 1,
          totalMinor: '100',
          minMinor: '100',
          maxMinor: '100',
          averageMinor: '100',
          medianMinor: '100',
        },
        {
          currency: 'USD',
          headcount: 4,
          totalMinor: '8',
          minMinor: '0',
          maxMinor: '5',
          averageMinor: '2',
          medianMinor: '2',
        },
      ],
    })
    assert.equal((await f.request('analytics/distribution')).status, 400)
    await f.request('employees', 'POST', {
      name: 'Band',
      jobTitle: 'Test',
      country: 'US',
      email: 'band@example.org',
      currency: 'USD',
      departmentId: dep,
      salaryMinor: '2500000',
    })
    const bands = (await f.request('analytics/distribution' + query + '&currency=USD')).data.bands
    assert.deepEqual(
      bands.map((b: { count: number }) => b.count),
      [4, 1, 0, 0, 0, 0],
    )
    assert.equal((await summary('&currency=USD')).salaryByCurrency[0].medianMinor, '2')
    assert.equal((await f.request('analytics/countries' + query)).data.length, 2)
    assert.equal((await f.request('analytics/departments' + query)).data[0].summary.headcount, 6)
  },
)
