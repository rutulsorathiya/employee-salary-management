import cookieParser from 'cookie-parser';
import { json, Router } from 'express';

import type { Db } from '../db-connections/postgres.connection.ts';

import { analyticsRepository } from '../components/analytics/analytics.repository.ts';
import { AnalyticsRoute } from '../components/analytics/analytics.route.ts';
import { analyticsService } from '../components/analytics/analytics.service.ts';

import { AuthMiddleware } from '../components/auth/auth.middleware.ts';
import { AuthRoute } from '../components/auth/auth.route.ts';
import { authService } from '../components/auth/auth.service.ts';
import { sessionRepository } from '../components/auth/session.repository.ts';

import { employeeRepository } from '../components/employee/employee.repository.ts';
import { EmployeeRoute } from '../components/employee/employee.route.ts';
import { employeeService } from '../components/employee/employee.service.ts';

import { referenceRepository } from '../components/reference/reference.repository.ts';
import { ReferenceRoute } from '../components/reference/reference.route.ts';

import { salaryRepository } from '../components/salary/salary.repository.ts';
import { SalaryRoute } from '../components/salary/salary.route.ts';
import { salaryService } from '../components/salary/salary.service.ts';

export function applicationRoutes(db: Db, secure: boolean, jwtSecret: string | undefined) {
  const router = Router();

  const auth = authService(sessionRepository(db), jwtSecret);
  const sessions = new AuthRoute(auth, secure);
  const authMiddleware = new AuthMiddleware(auth, sessions.cookieName);

  const employees = employeeService(employeeRepository(db));
  const salaries = salaryService(salaryRepository(db));
  const analytics = analyticsService(analyticsRepository(db));

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));

  router.use(json({ limit: '12kb' }), cookieParser());

  router.use('/auth', sessions.publicRoutes);

  // Register all protected routes below the shared HR and CSRF guard.
  router.use(authMiddleware.requireHR);
  router.use('/auth', sessions.protectedRoutes);
  router.use('/employees', new EmployeeRoute(employees).router, new SalaryRoute(salaries).router);
  router.use('/analytics', new AnalyticsRoute(analytics).router);
  router.use(new ReferenceRoute(referenceRepository(db)).router);

  return router;
}
