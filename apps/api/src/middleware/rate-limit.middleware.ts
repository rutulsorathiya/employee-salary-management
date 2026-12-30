import { rateLimit } from 'express-rate-limit';

export function apiLimit(requestsPerMinute: number) {
  return rateLimit({
    windowMs: 60_000,
    limit: requestsPerMinute,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again shortly.' },
  });
}

export function loginLimits() {
  const limits = {
    windowMs: 900000,
    message: { code: 'RATE_LIMITED', message: 'Too many attempts. Try later.' },
  };

  return [
    rateLimit({ ...limits, limit: 40 }),
    rateLimit({
      ...limits,
      limit: 12,

      keyGenerator: (req) =>
        String(req.body?.email ?? '')
          .trim()
          .toLowerCase(),
    }),
  ];
}
