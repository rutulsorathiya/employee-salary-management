import type { RequestHandler } from 'express';
import { z } from 'zod';

import { login } from '../../../../../shared/contracts.ts';
import { validated } from '../../middleware/validation.middleware.ts';
import { lifetimeSeconds } from '../../security/jwt.ts';
import { currentAuth } from './auth.middleware.ts';
import type { AuthService } from './auth.service.ts';

const loginRequest = z.object({ body: login });

export function authController(auth: AuthService, secure: boolean) {
  const cookieName = secure ? '__Host-acme_session' : 'acme_local';
  const options = { secure, httpOnly: true, sameSite: 'lax' as const, path: '/' };

  const signIn = validated(loginRequest, async ({ body }, res, req) => {
    const previous = req.cookies[cookieName];
    const result = await auth.login(body, typeof previous === 'string' ? previous : '');

    res.cookie(cookieName, result.accessToken, { ...options, maxAge: lifetimeSeconds * 1000 }).json(result);
  });

  const profile: RequestHandler = (_req, res) => {
    res.json(currentAuth(res).session);
  };

  const signOut: RequestHandler = async (_req, res) => {
    await auth.logout(currentAuth(res).tokenDigest);

    res.clearCookie(cookieName, options).sendStatus(204);
  };

  return { cookieName, signIn, profile, signOut };
}
