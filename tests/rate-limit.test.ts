import test, { type TestContext } from 'node:test'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import { database } from '../apps/api/src/db-connections/postgres.connection.ts'
import { createApp } from '../apps/api/src/app.ts'

const origin = 'http://localhost:5173'

async function startApi(t: TestContext, limit?: number) {
  const db = database('postgres://localhost:1/unused')
  const server = createApp(db, origin, randomBytes(32).toString('hex'), limit).listen(
    0,
    '127.0.0.1',
  )
  t.after(async () => {
    server.close()
    await db.end()
  })
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address !== 'string')
  return (path: string, method = 'GET', body?: unknown) =>
    fetch('http://127.0.0.1:' + address.port + '/api/' + path, {
      method,
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
}

test('login limits by email and IP apply before credential checks', async (t) => {
  const request = await startApi(t)
  // Missing passwords exercise the limiters and validation without accessing the database.
  const attempt = async (email: string) => (await request('auth/login', 'POST', { email })).status
  for (let i = 0; i < 12; i++) assert.equal(await attempt('hr@example.com'), 400)
  assert.equal(await attempt('HR@example.com'), 429)
  for (let i = 13; i < 40; i++) assert.equal(await attempt('user' + i + '@example.com'), 400)
  assert.equal(await attempt('another@example.com'), 429)
  assert.equal((await request('health')).status, 200)
})

test('API rate limit is shared by public and protected routes and returns retry details', async (t) => {
  const request = await startApi(t, 2)
  assert.equal((await request('health')).status, 200)
  assert.equal((await request('employees')).status, 401)
  for (const [path, method] of [
    ['auth/login', 'POST'],
    ['auth/logout', 'POST'],
    ['auth/refresh', 'POST'],
    ['health', 'GET'],
    ['analytics/summary', 'GET'],
    ['employees/123/salary', 'PATCH'],
  ]) {
    const response = await request(path, method)
    assert.equal(response.status, 429)
    assert.equal(response.headers.get('access-control-allow-origin'), origin)
    assert.ok(Number(response.headers.get('retry-after')) > 0)
    assert.equal((await response.json()).code, 'RATE_LIMITED')
  }
})
