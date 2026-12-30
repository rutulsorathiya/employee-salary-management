import {database} from '../apps/api/src/database.ts'
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'

const dir = resolve('.data')
mkdirSync(dir, { recursive: true })
const key = resolve(dir, 'password')
if (!existsSync(key)) writeFileSync(key, randomBytes(24).toString('hex'), { mode: 0o600 })
const password = readFileSync(key, 'utf8')
const databaseDir = resolve(dir, 'cluster')
const pg = new EmbeddedPostgres({
  databaseDir,
  user: 'postgres',
  password,
  port: 55439,
  persistent: true,
  authMethod: 'scram-sha-256',
  initdbFlags: ['--encoding=UTF8','--locale=C'],
  postgresFlags: ['-h', '127.0.0.1'],
})
if (!existsSync(resolve(databaseDir, 'PG_VERSION'))) await pg.initialise()
await pg.start()
const url='postgres://postgres:'+password+'@127.0.0.1:55439/'
const admin=database(url+'postgres')
try {
for (const name of ['acme','acme_test']){
 if(!(await admin.query('SELECT 1 FROM pg_database WHERE datname=$1',[name])).rowCount)
 await admin.query("CREATE DATABASE "+name+" TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'")
}
}finally{await admin.end()}
if (!existsSync('.env'))
  writeFileSync(
    '.env',
    [
      'DATABASE_URL='+url+'acme',
'TEST_DATABASE_URL='+url+'acme_test',
      'DEMO_PASSWORD=' + randomBytes(15).toString('base64url'),
      'APP_ORIGIN=http://localhost:3100',
      'PORT=3100',
      '',
    ].join('\n'),
    { mode: 0o600, flag: 'wx' },
  )
console.log('Local database ready on 127.0.0.1:55439')
process.once('SIGINT', () => void pg.stop())
process.once('SIGTERM', () => void pg.stop())
