import { Router } from 'express'
import { createHash, randomBytes } from 'node:crypto'
import { rateLimit } from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import { login } from '../../../shared/contracts.ts'
import type { Db } from './database.ts'
import { Failure } from './errors.ts'
import { verifyPassword } from './password.ts'
import { sessions } from './repositories/session.ts'
const digest = (id: string) => createHash('sha256').update(id).digest('hex')
const token = () => randomBytes(32).toString('hex')
export function auth(db: Db, origin: string) {
  const store = sessions(db)
  const router = Router()
  const secure = origin.startsWith('https:')
  const key = secure ? '__Host-acme_session' : 'acme_local'
  const options = { secure, httpOnly: true, sameSite: 'lax' as const, path: '/' }
  const limits = {
    windowMs: 900000,
    message: { code: 'RATE_LIMITED', message: 'Too many attempts. Try later.' },
  }
  router.use(cookieParser(), (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!['GET', 'HEAD'].includes(req.method) && req.get('origin') !== origin)
      throw new Failure(403, 'INVALID_ORIGIN', 'Request origin rejected.')
    res.locals.digest = digest(typeof req.cookies[key] === 'string' ? req.cookies[key] : '')
    next()
  })
  router.post(
    '/auth/login',
    rateLimit({ ...limits, limit: 40 }),
    rateLimit({
      ...limits,
      limit: 12,
      keyGenerator: (req) =>
        String(req.body?.email ?? '')
          .trim()
          .toLowerCase(),
    }),
    async (req, res) => {
      const { email, password } = login.parse(req.body)
      const user = await store.user(email)
      if (!(await verifyPassword(password, user?.password_hash)))
        throw new Failure(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
      await store.remove(res.locals.digest)
      const id = token()
      await store.start(digest(id), user.id, token())
      res.cookie(key, id, { ...options, maxAge: 8 * 3600000 }).json(await store.find(digest(id)))
    },
  )
  router.use(async (req, res, next) => {
    const session = await store.find(res.locals.digest)
    if (!session) throw new Failure(401, 'SESSION_REQUIRED', 'Please sign in.')
    if (session.role !== 'HR') throw new Failure(403, 'ACCESS_DENIED', 'HR access required.')
    if (!['GET', 'HEAD'].includes(req.method) && req.get('X-CSRF-Token') !== session.csrfToken)
      throw new Failure(403, 'INVALID_CSRF', 'Refresh before submitting.')
    res.locals.session = session
    next()
  })
  router.get('/auth/me', (_req, res) => res.json(res.locals.session))
  router.post('/auth/logout', async (_req, res) => {
    await store.remove(res.locals.digest)
    res.clearCookie(key, options).sendStatus(204)
  })
  return router
}
