import { Router } from 'express';

import { loginLimits } from '../../middleware/rate-limit.middleware.ts';
import { authController } from './auth.controller.ts';
import type { AuthService } from './auth.service.ts';

export function authRoutes(auth: AuthService, secure: boolean) {
  const controller = authController(auth, secure);
  const publicRoutes = Router();

  publicRoutes.post('/login', ...loginLimits(), controller.signIn);

  const protectedRoutes = Router();

  protectedRoutes.get('/me', controller.profile);
  protectedRoutes.post('/logout', controller.signOut);

  return { cookieName: controller.cookieName, publicRoutes, protectedRoutes };
}
