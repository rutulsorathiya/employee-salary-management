import type { CookieOptions, RequestHandler } from 'express';

import type { ValidatedHandler } from '../../middleware/validation.middleware.ts';
import { lifetimeSeconds } from '../../security/jwt.ts';
import { currentAuth } from './auth.middleware.ts';
import type { AuthService } from './auth.service.ts';
import type { authValidator } from './auth.validator.ts';

export class AuthController {
  private readonly auth: AuthService;
  private readonly options: CookieOptions;
  readonly cookieName: string;

  constructor(auth: AuthService, secure: boolean) {
    this.auth = auth;
    this.cookieName = secure ? '__Host-acme_session' : 'acme_local';
    this.options = { secure, httpOnly: true, sameSite: 'lax', path: '/' };
  }

  readonly signIn: ValidatedHandler<typeof authValidator.signIn> = async (req, res) => {
    const { body } = res.locals.input;
    const previous = req.cookies[this.cookieName];
    const result = await this.auth.login(body, typeof previous === 'string' ? previous : '');

    res.cookie(this.cookieName, result.accessToken, { ...this.options, maxAge: lifetimeSeconds * 1000 }).json(result);
  };

  readonly profile: RequestHandler = (_req, res) => {
    res.json(currentAuth(res).session);
  };

  readonly signOut: RequestHandler = async (_req, res) => {
    await this.auth.logout(currentAuth(res).tokenDigest);

    res.clearCookie(this.cookieName, this.options).sendStatus(204);
  };
}
