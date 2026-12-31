import assert from 'node:assert/strict'
import test from 'node:test'
import { database, transaction } from '../apps/api/src/db-connections/postgres.connection.ts'

test('idle client errors log only the database error code', async (t) => {
  const pool = database('postgres://localhost:1/unused')
  t.after(() => pool.end())
  const log = t.mock.method(console, 'error', () => {})
  const error = Object.assign(new Error('private details'), { code: '08006' })

  pool.emit('error', error)

  assert.equal(log.mock.callCount(), 1)
  const output = JSON.stringify(log.mock.calls[0].arguments)
  assert.match(output, /08006/)
  assert.doesNotMatch(output, /private details/)
})

test('rollback failure discards the client and preserves the write failure', async (t) => {
  const pool = database('postgres://localhost:1/unused')
  t.after(() => pool.end())
  t.mock.method(console, 'error', () => {})
  const release = t.mock.fn()
  const original = new Error('write failed')
  const commands: string[] = []
  const query = async (sql: string) => {
    commands.push(sql)
    if (sql === 'ROLLBACK') throw new Error('connection lost')
  }
  t.mock.method(pool, 'connect', async () => ({ query, release }))

  await assert.rejects(
    transaction(pool, async () => {
      throw original
    }),
    (error) => error === original,
  )

  assert.deepEqual(commands, ['BEGIN', 'ROLLBACK'])
  assert.equal(release.mock.callCount(), 1)
  assert.equal(release.mock.calls[0].arguments[0], true)
})
