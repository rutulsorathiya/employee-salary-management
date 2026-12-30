import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from './fixture.ts'

test(
  'protect routes, enforce CSRF and revoke sessions',
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const api = await fixture()
    t.after(api.close)
    const { request, credentials, db } = api
    const anonymous = await fetch(api.base + '/api/employees', { headers: { Origin: api.origin } })
    assert.equal(anonymous.status, 401)
    assert.equal(anonymous.headers.get('access-control-allow-origin'), api.origin)
    assert.equal(anonymous.headers.get('access-control-allow-credentials'), 'true')
    assert.equal(
      (await request('auth/login', 'POST', credentials, { origin: 'https://invalid.example' }))
        .status,
      403,
    )
    assert.equal(
      (await request('auth/login', 'POST', { ...credentials, password: 'wrong' })).status,
      401,
    )
    const login = await api.signIn()
    assert.equal(login.status, 200)
    assert.ok(login.setCookie && login.setCookie.includes('HttpOnly'))
    const cookie = login.setCookie.split(';')[0]
    assert.match(cookie, /^__Host-salary_refresh=[a-f0-9]{64}$/)
    assert.match(login.setCookie, /Secure/)
    assert.match(login.setCookie, /SameSite=Strict/)
    assert.match(login.setCookie, /Max-Age=604800/)
    const noBearer = { authorization: '' }
    assert.equal((await request('auth/me', 'GET', undefined, noBearer)).status, 401)
    const refresh = (headers = {}) =>
      request('auth/refresh', 'POST', undefined, { ...noBearer, ...headers })
    assert.equal((await refresh({ cookie: cookie + 'x' })).status, 401)
    assert.equal((await refresh({ cookie: '' })).status, 401)
    assert.equal((await refresh({ origin: 'https://invalid.example' })).status, 403)
    const renewed = await refresh()
    assert.equal(renewed.status, 200)
    assert.notEqual(renewed.data.accessToken, login.data.accessToken)
    assert.equal(renewed.data.csrfToken, login.data.csrfToken)
    assert.equal('refreshToken' in renewed.data, false)
    const fresh = { authorization: 'Bearer ' + renewed.data.accessToken, cookie: '' }
    assert.equal((await request('auth/me', 'GET', undefined, fresh)).status, 200)
    assert.deepEqual(Object.keys(login.data).sort(), [
      'accessToken',
      'csrfToken',
      'email',
      'id',
      'name',
      'role',
    ])
    const { accessToken } = login.data
    assert.ok(typeof accessToken === 'string' && accessToken.split('.').length === 3)
    const bearer = { authorization: 'Bearer ' + accessToken, cookie: '' }
    assert.equal((await request('employees', 'GET', undefined, bearer)).status, 200)
    assert.equal(
      (await request('auth/me', 'GET', undefined, { authorization: 'Bearer invalid' })).status,
      401,
    )
    assert.equal(
      (await request('auth/me', 'GET', undefined, { authorization: 'Basic abc' })).status,
      401,
    )
    assert.equal((await request('auth/me', 'GET', undefined, bearer)).data.id, login.data.id)
    const profile = await request('auth/me')
    assert.equal(profile.data.role, 'HR')
    assert.equal('accessToken' in profile.data, false)
    assert.equal(
      (await request('auth/logout', 'POST', undefined, { 'X-CSRF-Token': '' })).status,
      403,
    )
    const logout = await request('auth/logout', 'POST', undefined, bearer)
    assert.equal(logout.status, 204)
    assert.match(logout.setCookie ?? '', /^__Host-salary_refresh=;/)
    assert.equal((await refresh()).status, 401)
    assert.equal((await request('auth/me', 'GET', undefined, fresh)).status, 401)
    assert.equal((await request('employees', 'GET', undefined, bearer)).status, 401)
    assert.equal((await request('auth/me')).status, 401)
    await api.signIn()
    await db.query("UPDATE sessions SET expires_at=now()-interval '1 second'")
    assert.equal((await refresh()).status, 401)
    assert.equal((await request('auth/me')).status, 401)
  },
)

test(
  'login rotates the browser session only after the new session is saved',
  {
    skip: !process.env.TEST_DATABASE_URL,
  },
  async (t) => {
    const f = await fixture()
    t.after(f.close)
    const first = await f.signIn()
    assert.equal(first.status, 200)
    const original = { authorization: 'Bearer ' + first.data.accessToken, cookie: '' }
    await f.db.query('ALTER TABLE sessions ADD CONSTRAINT simulate_failure CHECK (false) NOT VALID')
    assert.equal((await f.signIn()).status, 500)
    assert.equal((await f.request('auth/me', 'GET', undefined, original)).status, 200)
    await f.db.query('ALTER TABLE sessions DROP CONSTRAINT simulate_failure')
    assert.equal((await f.signIn()).status, 200)
    assert.equal((await f.request('auth/me', 'GET', undefined, original)).status, 401)
    assert.equal((await f.request('auth/me')).status, 200)
  },
)
