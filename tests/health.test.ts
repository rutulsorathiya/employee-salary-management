import { randomBytes } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../apps/api/src/app.ts'
import { database } from '../apps/api/src/db-connections/postgres.connection.ts'

test('health is public and every HR module requires authentication before validation', async (t) => {
  const db = database('postgres://localhost:1/unused')
  const server = createApp(db, 'http://localhost:3100', randomBytes(32).toString('hex')).listen(
    0,
    '127.0.0.1',
  )
  t.after(async () => {
    server.close()
    await db.end()
  })
  await once(server, 'listening')
  const addr = server.address()
  assert(addr && typeof addr !== 'string')
  const response: Response = await fetch('http://127.0.0.1:' + addr.port + '/api/health')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
  for (const path of [
    'auth/me',
    'employees',
    'employees/invalid/salary-history',
    'analytics/summary',
    'countries',
    'departments',
  ]) {
    const denied: Response = await fetch('http://127.0.0.1:' + addr.port + '/api/' + path)
    assert.equal(denied.status, 401, path)
    assert.equal((await denied.json()).code, 'SESSION_REQUIRED')
  }
})

test('the API issues distinct request IDs for public, rejected and rate-limited requests', async (t) => {
  const db = database('postgres://localhost:1/unused')
  const origin = 'http://localhost:5173'
  const server = createApp(db, origin, randomBytes(32).toString('hex'), 2).listen(0, '127.0.0.1')
  t.after(async () => {
    server.close()
    await db.end()
  })
  await once(server, 'listening')
  const address = server.address()
  assert(address && typeof address !== 'string')
  const ids = new Set<string>()
  for (const [path, status] of [
    ['health', 200],
    ['employees', 401],
    ['health', 429],
  ] as const) {
    const response: Response = await fetch('http://127.0.0.1:' + address.port + '/api/' + path, {
      headers: { origin, 'X-Request-Id': 'client-value' },
    })
    assert.equal(response.status, status)
    const id = response.headers.get('x-request-id')
    assert.ok(
      id && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id),
    )
    assert.match(response.headers.get('access-control-expose-headers') ?? '', /x-request-id/i)
    ids.add(id)
  }
  assert.equal(ids.size, 3)
})
