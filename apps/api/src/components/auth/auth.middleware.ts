import type { RequestHandler, Response } from 'express';

import type { AuthService } from './auth.service.ts';
import { Failure } from '../../errors.ts';

// Never fall back to a valid cookie when an explicit Authorization header is invalid.
function requestToken(header: string | undefined, cookie: unknown) {
  if (header !== undefined) return /^Bearer ([^\s]+)$/i.exec(header)?.[1] ?? '';

  return typeof cookie === 'string' ? cookie : '';
}

type Authenticated = Awaited<ReturnType<AuthService['authenticate']>>;

export function currentAuth(res: Response): Authenticated {
  if (!res.locals.auth) throw new Failure('SESSION_REQUIRED');

  return res.locals.auth;
}

export class AuthMiddleware {
  private readonly auth: AuthService;
  private readonly cookieName: string;

  constructor(auth: AuthService, cookieName: string) {
    this.auth = auth;
    this.cookieName = cookieName;
  }

  readonly requireHR: RequestHandler = async (req, res, next) => {
    const token = requestToken(req.get('Authorization'), req.cookies[this.cookieName]);
    const identity = await this.auth.authenticate(token);

    if (!['GET', 'HEAD'].includes(req.method) && req.get('X-CSRF-Token') !== identity.session.csrfToken)
      throw new Failure('INVALID_CSRF');

    res.locals.auth = identity;
    next();
  };
}
