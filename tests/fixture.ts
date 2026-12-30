import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { database } from '../apps/api/src/db-connections/postgres.connection.ts'
import { setup } from '../apps/api/db/migrate.ts'
import { createApp } from '../apps/api/src/app.ts'

type TestWeb = { origin: string; close: () => Promise<void> }
export async function fixture(startWeb?: (apiOrigin: string) => Promise<TestWeb>) {
  const url = new URL(process.env.TEST_DATABASE_URL ?? '')
  if (!url.pathname.endsWith('_test')) throw Error('Use a dedicated _test database')
  const schema = 'spec_' + randomBytes(8).toString('hex')
  const admin = database(url.href)
  await admin.query('CREATE SCHEMA ' + schema)
  url.searchParams.set('options', '-c search_path=' + schema)
  const db = database(url.href)
  const credentials = { email: 'hr@example.com', password: '123456' }
  await setup(db, credentials.password)
  const server = createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const addr = server.address()
  if (!addr || typeof addr === 'string') throw Error('No TCP server')
  const base = 'http://127.0.0.1:' + addr.port
  const web = await startWeb?.(base)
  const origin = web?.origin ?? base
  const app = createApp(db, origin, randomBytes(32).toString('hex'))
  let pending: { path: string; wait: Promise<void> } | undefined
  server.on('request', async (req, res) => {
    if (pending && req.method === 'GET' && req.url?.split('?')[0].endsWith(pending.path))
      await pending.wait
    if (!res.destroyed) app(req, res)
  })
  let bearer = '',
    cookie = '',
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
        authorization: bearer,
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
      bearer = 'Bearer ' + data.accessToken
    }
    return { status: response.status, data, setCookie: response.headers.get('set-cookie') }
  }
  return {
    db,
    request,
    credentials,
    base,
    origin,
    holdReads(path: string) {
      let release!: () => void
      const wait = new Promise<void>((resolve) => {
        release = resolve
      })
      pending = { path, wait }
      return () => {
        pending = undefined
        release()
      }
    },
    signIn: () => request('auth/login', 'POST', credentials),
    async close() {
      await web?.close()
      server.close()
      await db.end()
      await admin.query('DROP SCHEMA ' + schema + ' CASCADE')
      await admin.end()
    },
  }
}
