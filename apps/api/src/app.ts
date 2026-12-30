import { reports } from './analytics.ts'
import { employeeRoutes } from './employees.ts'
import { auth } from './auth.ts'
import { errors, Failure } from './errors.ts'
import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { rateLimit } from 'express-rate-limit'
import type { Db } from './database.ts'

export function createApp(
  db: Db,
  origin: string,
  jwtSecret: string | undefined,
  requestsPerMinute = 300,
) {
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
  const allowed = new URL(origin)
  if (!['http:', 'https:'].includes(allowed.protocol) || allowed.origin !== origin) {
    throw Error('APP_ORIGIN must be the exact React origin without a trailing slash.')
  }
  app.use(
    '/api',
    cors({
      origin(requestOrigin, done) {
        if (requestOrigin !== undefined && requestOrigin !== origin) {
          return done(new Failure(403, 'INVALID_ORIGIN', 'Request origin rejected.'))
        }
        done(null, origin)
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH'],
      allowedHeaders: ['Authorization', 'Content-Type', 'X-CSRF-Token'],
      exposedHeaders: ['Retry-After', 'RateLimit', 'RateLimit-Policy'],
      preflightContinue: true,
      maxAge: 600,
    }),
  )
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      limit: requestsPerMinute,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again shortly.' },
    }),
  )
  app.options('/api/{*path}', (_req, res) => res.sendStatus(204))
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.use('/api', express.json({ limit: '12kb' }), auth(db, origin, jwtSecret))
  app.use('/api', employeeRoutes(db))
  app.use('/api/analytics', reports(db))
  app.use('/api', errors)
  app.use('/api', (_req, res) =>
    res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown route' }),
  )
  return app
}
