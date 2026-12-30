import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { database } from '../apps/api/src/database.ts'
import { setup } from '../apps/api/db/migrate.ts'
import { createApp } from '../apps/api/src/app.ts'

export async function fixture() {
  const url = new URL(process.env.TEST_DATABASE_URL ?? '')
  if (!url.pathname.endsWith('_test')) throw Error('Use a dedicated _test database')
  const schema = 'spec_' + randomBytes(8).toString('hex')
  const admin = database(url.href)
  await admin.query('CREATE SCHEMA ' + schema)
  url.searchParams.set('options', '-c search_path=' + schema)
  const db = database(url.href)
  const credentials = { email: 'hr@example.com', password: randomBytes(16).toString('hex') }
  await setup(db, credentials.password)
  const server = createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw Error('No TCP server')
  const base = 'http://127.0.0.1:' + addr.port
  const origin = base
  server.on('request', createApp(db, base))
  let cookie = '',
    token = ''
  async function request(
    path: string,
    method = 'GET',
    body?: unknown,
    headers: Record<string, string> = {},
  ) {
    const response = await fetch(base + '/api/' + path, {
      method,
      headers: {
        origin,
        cookie,
        'X-CSRF-Token': token,
        'Content-Type': 'application/json',
        ...headers,
      },
      body: JSON.stringify(body),
    })
    const data = response.status === 204 ? null : await response.json()
    if (path === 'auth/login' && response.ok) {
      cookie = response.headers.get('set-cookie')!.split(';')[0]
      token = data.csrfToken
    }
    return { status: response.status, data }
  }
  return {
    db,
    request,
    credentials,
    base,
    signIn: () => request('auth/login', 'POST', credentials),
    async close() {
      server.close()
      await db.end()
      await admin.query('DROP SCHEMA ' + schema + ' CASCADE')
      await admin.end()
    },
  }
}
