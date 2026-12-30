import express from 'express'
import helmet from 'helmet'
import { resolve } from 'node:path'
import type { Db } from './database.ts'

export function createApp(_db: Db, origin: string) {
  const app = express()
  app.disable('x-powered-by')
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { upgradeInsecureRequests: origin.startsWith('https:') ? [] : null },
      },
      strictTransportSecurity: origin.startsWith('https:'),
    }),
  )
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.use('/api', (_req, res) =>
    res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown route' }),
  )
  const root = resolve('apps/web/dist')
  app.use(express.static(root))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve(root, 'index.html')))
  return app
}
