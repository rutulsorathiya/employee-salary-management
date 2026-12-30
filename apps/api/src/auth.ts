import { Router } from 'express'
import { createHash, randomBytes } from 'node:crypto'
import { rateLimit } from 'express-rate-limit'
import cookieParser from 'cookie-parser'
import { login } from '../../../shared/contracts.ts'
import type { Db } from './database.ts'
import { Failure } from './errors.ts'
import { verifyPassword } from './password.ts'
import { sessions } from './repositories/session.ts'
import { sessionTokens, lifetimeSeconds } from './jwt.ts'

// Never fall back to a valid cookie when an explicit Authorization header is invalid.
function requestToken(header: string | undefined, cookie: unknown) {
  if (header !== undefined) return /^Bearer ([^\s]+)$/i.exec(header)?.[1] ?? ''
  return typeof cookie === 'string' ? cookie : ''
}
const digest = (token: string) => createHash('sha256').update(token).digest('hex')
export function auth(db: Db, origin: string, jwtSecret: string | undefined) {
  const tokens = sessionTokens(jwtSecret)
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
      const previousToken = req.cookies[key]
      await store.remove(digest(typeof previousToken === 'string' ? previousToken : ''))
      const jwt = await tokens.issue(user.id)
      const hash = digest(jwt)
      await store.start(hash, user.id, randomBytes(32).toString('hex'), lifetimeSeconds)
      res
        .cookie(key, jwt, { ...options, maxAge: lifetimeSeconds * 1000 })
        .json({ ...(await store.find(hash)), accessToken: jwt })
    },
  )
  router.use(async function requireHR(req, res, next) {
    const token = requestToken(req.get('Authorization'), req.cookies[key])
    const subject = await tokens.verify(token)
    res.locals.digest = digest(token)
    const session = subject ? await store.find(res.locals.digest) : undefined
    if (!session || session.id !== subject)
      throw new Failure(401, 'SESSION_REQUIRED', 'Please sign in.')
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
