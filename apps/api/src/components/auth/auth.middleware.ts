import type { RequestHandler, Response } from 'express';

import type { AuthService } from './auth.service.ts';
import { Failure } from '../../errors.ts';

type Authenticated = Awaited<ReturnType<AuthService['authenticate']>>;

export function currentAuth(res: Response): Authenticated {
  if (!res.locals.auth) throw new Failure('SESSION_REQUIRED');

  return res.locals.auth;
}

export class AuthMiddleware {
  private readonly auth: AuthService;

  constructor(auth: AuthService) {
    this.auth = auth;
  }

  readonly requireHR: RequestHandler = async (req, res, next) => {
    const token = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '')?.[1] ?? '';
    const identity = await this.auth.authenticate(token);

    if (!['GET', 'HEAD'].includes(req.method) && req.get('X-CSRF-Token') !== identity.session.csrfToken)
      throw new Failure('INVALID_CSRF');

    res.locals.auth = identity;
    next();
  };
}
