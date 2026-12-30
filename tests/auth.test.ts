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
    assert.ok(/^acme_local=[\w-]+\.[\w-]+\.[\w-]+$/.test(cookie))
    assert.equal((await request('auth/me', 'GET', undefined, { cookie: cookie + 'x' })).status, 401)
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
    assert.equal((await request('auth/logout', 'POST', undefined, bearer)).status, 204)
    assert.equal((await request('employees', 'GET', undefined, bearer)).status, 401)
    assert.equal((await request('auth/me')).status, 401)
    await api.signIn()
    await db.query("UPDATE sessions SET expires_at=now()-interval '1 second'")
    assert.equal((await request('auth/me')).status, 401)
  },
)
