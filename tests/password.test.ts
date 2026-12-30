import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hashPassword, verifyPassword } from '../apps/api/src/security/password.ts'
test('salt each password and reject incorrect or unknown logins', async () => {
  const hash = await hashPassword('example')
  assert.notEqual(hash, await hashPassword('example'))
  assert(await verifyPassword('example', hash))
  assert(!(await verifyPassword('wrong', hash)))
  assert(!(await verifyPassword('example')))
})
