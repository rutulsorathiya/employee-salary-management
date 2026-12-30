import cookieParser from 'cookie-parser';
import { json, Router } from 'express';

import type { Db } from '../db-connections/postgres.connection.ts';

import { analyticsRepository } from '../components/analytics/analytics.repository.ts';
import { analyticsRoutes } from '../components/analytics/analytics.route.ts';
import { analyticsService } from '../components/analytics/analytics.service.ts';

import { requireHR } from '../components/auth/auth.middleware.ts';
import { authRoutes } from '../components/auth/auth.route.ts';
import { authService } from '../components/auth/auth.service.ts';
import { sessionRepository } from '../components/auth/session.repository.ts';

import { employeeRepository } from '../components/employee/employee.repository.ts';
import { employeeRoutes } from '../components/employee/employee.route.ts';
import { employeeService } from '../components/employee/employee.service.ts';

import { referenceRepository } from '../components/reference/reference.repository.ts';
import { referenceRoutes } from '../components/reference/reference.route.ts';

import { salaryRepository } from '../components/salary/salary.repository.ts';
import { salaryRoutes } from '../components/salary/salary.route.ts';
import { salaryService } from '../components/salary/salary.service.ts';

export function applicationRoutes(db: Db, secure: boolean, jwtSecret: string | undefined) {
  const router = Router();

  const auth = authService(sessionRepository(db), jwtSecret);
  const sessions = authRoutes(auth, secure);

  const employees = employeeService(employeeRepository(db));
  const salaries = salaryService(salaryRepository(db));
  const analytics = analyticsService(analyticsRepository(db));

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));

  router.use(json({ limit: '12kb' }), cookieParser());

  router.use('/auth', sessions.publicRoutes);

  // Register all protected routes below the shared HR and CSRF guard.
  router.use(requireHR(auth, sessions.cookieName));
  router.use('/auth', sessions.protectedRoutes);
  router.use('/employees', employeeRoutes(employees), salaryRoutes(salaries));
  router.use('/analytics', analyticsRoutes(analytics));
  router.use(referenceRoutes(referenceRepository(db)));

  return router;
}
