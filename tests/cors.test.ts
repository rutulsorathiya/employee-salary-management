import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createApp } from '../apps/api/src/app.ts'
import { database } from '../apps/api/src/db-connections/postgres.connection.ts'

test('CORS allows only the configured UI and handles preflight before authentication', async (t) => {
  const db = database('postgres://localhost:1/unused')
  const origin = 'http://localhost:5173'
  const server = createApp(db, origin, randomBytes(32).toString('hex')).listen(0, '127.0.0.1')
  t.after(async () => {
    server.close()
    await db.end()
  })
  await once(server, 'listening')
  const addr = server.address()
  assert(addr && typeof addr !== 'string')
  const base = 'http://127.0.0.1:' + addr.port
  const preflight = (from: string) =>
    fetch(base + '/api/employees/123/salary', {
      method: 'OPTIONS',
      headers: {
        Origin: from,
        'Access-Control-Request-Method': 'PATCH',
        'Access-Control-Request-Headers': 'content-type,x-csrf-token',
      },
    })
  const allowed = await preflight(origin)
  assert.equal(allowed.status, 204)
  assert.equal(allowed.headers.get('access-control-allow-origin'), origin)
  assert.equal(allowed.headers.get('access-control-allow-credentials'), 'true')
  assert.match(allowed.headers.get('access-control-allow-methods') ?? '', /PATCH/)
  assert.match(allowed.headers.get('access-control-allow-headers') ?? '', /x-csrf-token/i)
  assert.match(allowed.headers.get('access-control-allow-headers') ?? '', /authorization/i)
  assert.match(allowed.headers.get('vary') ?? '', /Origin/i)
  for (const bad of ['null', 'http://localhost:51730', 'https://untrusted.example']) {
    const denied = await preflight(bad)
    assert.equal(denied.status, 403)
    assert.equal(denied.headers.get('access-control-allow-origin'), null)
  }
  const response = await fetch(base + '/api/health', { headers: { Origin: origin } })
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  const noOrigin = await fetch(base + '/api/auth/login', { method: 'POST' })
  assert.equal(noOrigin.status, 403)
  const rejected = await fetch(base + '/api/health', {
    headers: { Origin: 'http://localhost:5174' },
  })
  assert.equal(rejected.status, 403)
  assert.equal(rejected.headers.get('access-control-allow-origin'), null)
  assert.equal((await fetch(base + '/')).status, 404)
})
