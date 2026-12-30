import { Router } from 'express';

import { loginLimits } from '../../middleware/rate-limit.middleware.ts';
import { validate } from '../../middleware/validation.middleware.ts';
import { AuthController } from './auth.controller.ts';
import type { AuthService } from './auth.service.ts';
import { authValidator } from './auth.validator.ts';

export class AuthRoute {
  readonly publicRoutes = Router();
  readonly protectedRoutes = Router();
  readonly cookieName: string;

  constructor(auth: AuthService, secure: boolean) {
    const controller = new AuthController(auth, secure);

    this.cookieName = controller.cookieName;

    this.publicRoutes.post('/login', ...loginLimits(), validate(authValidator.signIn), controller.signIn);

    this.protectedRoutes.get('/me', controller.profile);
    this.protectedRoutes.post('/logout', controller.signOut);
  }
}
