import express from 'express'
import cookieParser from 'cookie-parser'
import type { Db } from './database.ts'
import { errorHandler } from './middleware/errorHandler.ts'
import { requireHR } from './middleware/requireHR.ts'
import { apiSecurity } from './middleware/security.ts'
import { analyticsRepository } from './repositories/analyticsRepository.ts'
import { employeeRepository } from './repositories/employeeRepository.ts'
import { referenceRepository } from './repositories/referenceRepository.ts'
import { salaryRepository } from './repositories/salaryRepository.ts'
import { sessionRepository } from './repositories/sessionRepository.ts'
import { analyticsRoutes } from './routes/analyticsRoutes.ts'
import { authRoutes } from './routes/authRoutes.ts'
import { employeeRoutes } from './routes/employeeRoutes.ts'
import { referenceRoutes } from './routes/referenceRoutes.ts'
import { analyticsService } from './services/analyticsService.ts'
import { authService } from './services/authService.ts'
import { employeeService } from './services/employeeService.ts'
import { salaryService } from './services/salaryService.ts'

export function createApp(
  db: Db,
  origin: string,
  jwtSecret: string | undefined,
  requestsPerMinute = 300,
) {
  const app = express()
  app.disable('x-powered-by')
  const auth = authService(sessionRepository(db), jwtSecret)
  const sessions = authRoutes(auth, origin.startsWith('https:'))
  const employees = employeeService(employeeRepository(db))
  const salaries = salaryService(salaryRepository(db))
  const analytics = analyticsService(analyticsRepository(db))

  app.use('/api', apiSecurity(origin, requestsPerMinute))
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.use('/api', express.json({ limit: '12kb' }), cookieParser())
  app.use('/api/auth', sessions.publicRoutes)

  // Every endpoint registered below this point requires an active HR session.
  app.use('/api', requireHR(auth, sessions.cookieName))
  app.use('/api/auth', sessions.protectedRoutes)
  app.use('/api/employees', employeeRoutes(employees, salaries))
  app.use('/api/analytics', analyticsRoutes(analytics))
  app.use('/api', referenceRoutes(referenceRepository(db)))
  app.use('/api', (_req, res) =>
    res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown route' }),
  )
  app.use('/api', errorHandler)
  return app
}
