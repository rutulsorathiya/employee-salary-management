import { execFileSync } from 'node:child_process'
import { database } from '../apps/api/src/database.ts'
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { createServer } from 'node:net'
import { once } from 'node:events'

const databaseDir = resolve('.data', 'cluster')
const port = Number(process.env.ACME_DB_PORT || 55439)
const host = '127.0.0.1'

async function portAvailable() {
  const probe = createServer()
  try {
    probe.listen(port, host)
    await once(probe, 'listening')
    return true
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') return false
    throw err
  } finally {
    probe.close()
  }
}

export async function localDatabase() {
  if (!existsSync('.env')) {
    if (existsSync(resolve(databaseDir, 'PG_VERSION')))
      throw Error('Restore the original .env for this cluster.')
    const url =
      'postgres://postgres:' + randomBytes(24).toString('hex') + '@' + host + ':' + port + '/'
    writeFileSync(
      '.env',
      [
        'DATABASE_URL=' + url + 'acme',
        'TEST_DATABASE_URL=' + url + 'acme_test',
        'DEMO_PASSWORD=' + randomBytes(15).toString('base64url'),
        'APP_ORIGIN=http://localhost:3100',
        'PORT=3100',
        '',
      ].join('\n'),
      { mode: 0o600, flag: 'wx' },
    )
  }
  process.loadEnvFile('.env')
  const url = new URL(process.env.DATABASE_URL ?? '')
  if (
    url.hostname !== host ||
    url.port !== String(port) ||
    url.pathname !== '/acme' ||
    url.search ||
    url.username !== 'postgres' ||
    !url.password
  )
    throw Error(
      'Local mode expects the generated .env. Use npm run setup for your own PostgreSQL database.',
    )
  const initialized = existsSync(resolve(databaseDir, 'PG_VERSION'))
  const available = await portAvailable()
  if (!available && (!initialized || !existsSync(resolve(databaseDir, 'postmaster.pid'))))
    throw Error('Local PostgreSQL port is occupied.')
  const pg = new EmbeddedPostgres({
    databaseDir,
    user: 'postgres',
    password: url.password,
    port,
    persistent: true,
    authMethod: 'scram-sha-256',
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-h', host],
    onLog: () => {},
  })
  // On Windows the wrapper force-kills PostgreSQL. Use pg_ctl for clean checkpoints.
  const win = process.platform === 'win32'
  const control = (...args: string[]) =>
    execFileSync(
      resolve('node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe'),
      ['-D', databaseDir, '-w', ...args],
      { windowsHide: true, timeout: 65000, stdio: ['ignore', 'ignore', 'inherit'] },
    )
  const stop = async () => {
    if (!available) return
    if (win) control('stop', '-m', 'fast')
    else await pg.stop()
  }
  if (available) {
    mkdirSync(resolve('.data'), { recursive: true })
    if (!initialized) await pg.initialise()
    if (win) control('start', '-l', resolve('.data/postgres.log'), '-o', '-h 127.0.0.1 -p ' + port)
    else await pg.start()
  }
  url.pathname = '/postgres'
  const admin = database(url.href)
  try {
    for (const name of ['acme', 'acme_test']) {
      if (!(await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [name])).rowCount)
        await admin.query(
          'CREATE DATABASE ' +
            name +
            " TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
        )
    }
  } catch (err) {
    await stop()
    throw err
  } finally {
    await admin.end()
  }
  return stop
}
