import { randomBytes } from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../apps/api/src/app.ts'
import { database } from '../apps/api/src/database.ts'

test('health is public and contains no configuration', async (t) => {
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
  const response = await fetch('http://127.0.0.1:' + addr.port + '/api/health')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})
