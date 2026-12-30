import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { z } from 'zod'

export const postgresPort = z.coerce.number().int().min(1).max(65535)

export function localEnv(port: number) {
  const template = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')
  return template
    .replaceAll('55439', String(postgresPort.parse(port)))
    .replaceAll('REPLACE_ME', randomBytes(24).toString('hex'))
    .replace(/^DEMO_PASSWORD=$/m, 'DEMO_PASSWORD=' + randomBytes(15).toString('base64url'))
}
