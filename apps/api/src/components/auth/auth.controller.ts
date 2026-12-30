import type { CookieOptions, RequestHandler } from 'express';

import type { ValidatedHandler } from '../../middleware/validation.middleware.ts';
import { currentAuth } from './auth.middleware.ts';
import { refreshSeconds, type AuthService } from './auth.service.ts';
import type { authValidator } from './auth.validator.ts';

const cookieName = '__Host-salary_refresh';
const options: CookieOptions = { secure: true, httpOnly: true, sameSite: 'strict', path: '/' };

export class AuthController {
  private readonly auth: AuthService;

  constructor(auth: AuthService) {
    this.auth = auth;
  }

  readonly signIn: ValidatedHandler<typeof authValidator.signIn> = async (req, res) => {
    const { body } = res.locals.input;
    const previous = req.cookies[cookieName];
    const { refreshToken, response } = await this.auth.login(body, typeof previous === 'string' ? previous : '');

    res.cookie(cookieName, refreshToken, { ...options, maxAge: refreshSeconds * 1000 }).json(response);
  };

  readonly refresh: RequestHandler = async (req, res) => {
    res.json(await this.auth.refresh(req.cookies[cookieName]));
  };

  readonly profile: RequestHandler = (_req, res) => {
    res.json(currentAuth(res).session);
  };

  readonly signOut: RequestHandler = async (_req, res) => {
    await this.auth.logout(currentAuth(res).tokenDigest);

    res.clearCookie(cookieName, options).sendStatus(204);
  };
}
