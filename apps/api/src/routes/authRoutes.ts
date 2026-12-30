import { Router } from 'express'
import { login } from '../../../../shared/contracts.ts'
import type { AuthService } from '../services/authService.ts'
import { lifetimeSeconds } from '../security/jwt.ts'
import { currentAuth } from '../middleware/requireHR.ts'
import { loginLimits } from '../middleware/rateLimits.ts'

export function authRoutes(auth: AuthService, secure: boolean) {
  const cookieName = secure ? '__Host-acme_session' : 'acme_local'
  const options = { secure, httpOnly: true, sameSite: 'lax' as const, path: '/' }

  const publicRoutes = Router()
  publicRoutes.post('/login', ...loginLimits(), async (req, res) => {
    const previous = req.cookies[cookieName]
    const result = await auth.login(
      login.parse(req.body),
      typeof previous === 'string' ? previous : '',
    )
    res
      .cookie(cookieName, result.accessToken, { ...options, maxAge: lifetimeSeconds * 1000 })
      .json(result)
  })

  const protectedRoutes = Router()
  protectedRoutes.get('/me', (_req, res) => res.json(currentAuth(res).session))
  protectedRoutes.post('/logout', async (_req, res) => {
    await auth.logout(currentAuth(res).tokenDigest)
    res.clearCookie(cookieName, options).sendStatus(204)
  })
  return { cookieName, publicRoutes, protectedRoutes }
}
