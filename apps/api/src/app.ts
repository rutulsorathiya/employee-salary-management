import { reports } from './analytics.ts'
import { employeeRoutes } from './employees.ts'
import { auth } from './auth.ts'
import { errors } from './errors.ts'
import express from 'express'
import helmet from 'helmet'
import { resolve } from 'node:path'
import type { Db } from './database.ts'

export function createApp(db: Db, origin: string) {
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
  app.use('/api', express.json({ limit: '12kb' }), auth(db, origin))
  app.use('/api', employeeRoutes(db))
  app.use('/api/analytics', reports(db))
  app.use('/api', errors)
  app.use('/api', (_req, res) =>
    res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown route' }),
  )
  const root = resolve('apps/web/dist')
  app.use(express.static(root))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve(root, 'index.html')))
  return app
}
