import assert from 'node:assert/strict'
import test from 'node:test'
import { parseEnv } from 'node:util'
import { localEnv } from '../scripts/environment.ts'

test('local environment keeps application and test databases separate on the selected port', () => {
  const env = parseEnv(localEnv(55440))
  assert.ok(env.DATABASE_URL && env.TEST_DATABASE_URL && env.APP_ORIGIN && env.DEMO_PASSWORD)
  assert.ok(env.JWT_SECRET && /^[0-9a-f]{64}$/.test(env.JWT_SECRET))
  assert.ok(parseEnv(localEnv(55440)).JWT_SECRET !== env.JWT_SECRET)
  const db = new URL(env.DATABASE_URL)
  const testDb = new URL(env.TEST_DATABASE_URL)
  assert.equal(db.port, env.SALARY_DB_PORT)
  assert.equal(testDb.port, '55440')
  assert.equal(db.pathname, '/salary')
  assert.equal(testDb.pathname, '/salary_test')
  assert.equal(env.APP_ORIGIN, 'http://localhost:5173')
  assert.equal(env.PORT, '3100')
  assert.ok(db.password && db.password === testDb.password)
  assert.equal(env.DEMO_PASSWORD, '123456')
  assert.notEqual(env.DEMO_PASSWORD, db.password)
  assert.notEqual(new URL(parseEnv(localEnv(55440)).DATABASE_URL!).password, db.password)
  assert.throws(() => localEnv(65536))
})
