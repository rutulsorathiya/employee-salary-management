import { fixture } from '../tests/fixture.ts'
import assert from 'node:assert/strict'
const f = await fixture()
try {
  await f.signIn()
  for (const path of [
    'employees',
    'employees?search=EMP-00001',
    'analytics/summary',
    'analytics/departments',
  ]) {
    const times: number[] = []
    for (let n = 0; n < 55; n++) {
      const start = performance.now()
      const { status } = await f.request(path)
      assert.equal(status, 200)
      if (n >= 5) times.push(performance.now() - start)
    }
    times.sort((a, b) => a - b)
    console.log(path, 'p50', times[24].toFixed(1), 'p95', times[47].toFixed(1))
  }
} finally {
  await f.close()
}
