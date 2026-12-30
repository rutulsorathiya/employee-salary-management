import { randomBytes } from 'node:crypto'
import { appendFileSync, readFileSync } from 'node:fs'
import { z } from 'zod'

export const postgresPort = z.coerce.number().int().min(1).max(65535)

export function localEnv(port: number) {
  const template = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
  return template
    .replaceAll('55439', String(postgresPort.parse(port)))
    .replaceAll('REPLACE_ME', randomBytes(24).toString('hex'))
    .replace(/^JWT_SECRET=$/m, 'JWT_SECRET=' + randomBytes(32).toString('hex'))
    .replace(/^DEMO_PASSWORD=$/m, 'DEMO_PASSWORD=' + randomBytes(15).toString('base64url'))
}

export function loadLocalEnv(path = '.env') {
  process.loadEnvFile(path)
  // Upgrade local installations created before JWT support without rotating existing keys.
  if (process.env.JWT_SECRET === undefined) {
    const secret = randomBytes(32).toString('hex')
    appendFileSync(path, '\n# API-only JWT signing key\nJWT_SECRET=' + secret + '\n')
    process.env.JWT_SECRET = secret
  }
}
