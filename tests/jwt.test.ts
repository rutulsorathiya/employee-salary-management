import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { sessionTokens } from '../apps/api/src/security/jwt.ts'

const secret = () => randomBytes(32).toString('hex')

test('require a 32-byte hex signing key', () => {
  for (const value of [undefined, '', 'short', 'z'.repeat(64)])
    assert.throws(() => sessionTokens(value), /JWT_SECRET/)
})

test('issue a unique signed token for each login and enforce the expiry boundary', async () => {
  const tokens = sessionTokens(secret())
  const now = new Date('2026-01-01T00:00:00Z')
  const id = randomUUID()
  const sid = secret()
  const token = await tokens.issue(id, sid, now)
  assert.equal(token.split('.').length, 3)
  assert.notEqual(token, await tokens.issue(id, sid, now))
  assert.deepEqual(await tokens.verify(token, now), { id, sid })
  assert.deepEqual(await tokens.verify(token, new Date('2026-01-01T00:14:59Z')), { id, sid })
  assert.equal(await tokens.verify(token, new Date('2026-01-01T00:15:00Z')), null)
})

test('reject malformed, altered, and incorrectly signed JWTs', async () => {
  const tokens = sessionTokens(secret())
  const token = await tokens.issue(randomUUID(), secret())
  const [header, body, signature] = token.split('.')
  const altered = (signature[0] === 'a' ? 'b' : 'a') + signature.slice(1)
  for (const invalid of ['', 'not-a-token', header + '.' + body + '.' + altered])
    assert.equal(await tokens.verify(invalid), null)
  assert.equal(await sessionTokens(secret()).verify(token), null)
})
