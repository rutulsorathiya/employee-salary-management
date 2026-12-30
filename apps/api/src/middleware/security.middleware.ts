import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { Failure } from '../errors.ts';
import { apiLimit } from './rate-limit.middleware.ts';

export function apiSecurity(origin: string, requestsPerMinute: number) {
  const router = Router();

  router.use((_req, res, next) => {
    res.set('X-Request-Id', randomUUID());
    next();
  });

  router.use(
    helmet({
      contentSecurityPolicy: {
        directives: { upgradeInsecureRequests: origin.startsWith('https:') ? [] : null },
      },
      strictTransportSecurity: origin.startsWith('https:'),
    }),
  );

  const allowed = new URL(origin);

  if (!['http:', 'https:'].includes(allowed.protocol) || allowed.origin !== origin) {
    throw Error('APP_ORIGIN must be the exact React origin without a trailing slash.');
  }

  router.use(
    cors({
      origin(requestOrigin, done) {
        if (requestOrigin !== undefined && requestOrigin !== origin) {
          return done(new Failure('INVALID_ORIGIN'));
        }

        done(null, origin);
      },

      credentials: true,
      methods: ['GET', 'POST', 'PATCH'],
      allowedHeaders: ['Authorization', 'Content-Type', 'X-CSRF-Token'],
      exposedHeaders: ['X-Request-Id', 'Retry-After', 'RateLimit', 'RateLimit-Policy'],
      preflightContinue: true,
      maxAge: 600,
    }),
  );

  router.use(apiLimit(requestsPerMinute));
  router.options('/{*path}', (_req, res) => res.sendStatus(204));

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');

    if (!['GET', 'HEAD'].includes(req.method) && req.get('origin') !== origin) throw new Failure('INVALID_ORIGIN');

    next();
  });

  return router;
}
