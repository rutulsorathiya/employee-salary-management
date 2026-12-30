import express from 'express';

import { applicationRoutes } from './config/application.config.ts';
import type { Db } from './db-connections/postgres.connection.ts';
import { errorHandler } from './middleware/error.middleware.ts';
import { apiSecurity } from './middleware/security.middleware.ts';

export function createApp(db: Db, origin: string, jwtSecret: string | undefined, requestsPerMinute = 300) {
  const app = express();

  app.disable('x-powered-by');

  app.use('/api', apiSecurity(origin, requestsPerMinute));
  app.use('/api', applicationRoutes(db, origin.startsWith('https:'), jwtSecret));

  app.use('/api', (_req, res) => res.status(404).json({ code: 'NOT_FOUND', message: 'Unknown route' }));
  app.use('/api', errorHandler);

  return app;
}
