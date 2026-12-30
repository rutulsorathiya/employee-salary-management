import { createHash, randomBytes } from 'node:crypto'
import type { z } from 'zod'
import type { login, LoginResponse } from '../../../../shared/contracts.ts'
import type { SessionRepository } from '../repositories/sessionRepository.ts'
import { sessionTokens, lifetimeSeconds } from '../security/jwt.ts'
import { verifyPassword } from '../security/password.ts'
import { Failure } from '../errors.ts'

const digest = (token: string) => createHash('sha256').update(token).digest('hex')

export function authService(store: SessionRepository, secret: string | undefined) {
  const tokens = sessionTokens(secret)
  return {
    async login(input: z.infer<typeof login>, previousToken: string): Promise<LoginResponse> {
      const user = await store.user(input.email)
      const valid = await verifyPassword(input.password, user?.passwordHash)
      if (!user || !valid) throw new Failure('INVALID_CREDENTIALS')
      const { id, name, email, role } = user
      const accessToken = await tokens.issue(id)
      const csrfToken = randomBytes(32).toString('hex')
      await store.replace(
        digest(previousToken),
        digest(accessToken),
        id,
        csrfToken,
        lifetimeSeconds,
      )
      return { id, name, email, role, csrfToken, accessToken }
    },

    async authenticate(token: string) {
      const subject = await tokens.verify(token)
      const tokenDigest = digest(token)
      const session = subject ? await store.find(tokenDigest) : undefined
      if (!session || session.id !== subject) throw new Failure('SESSION_REQUIRED')
      if (session.role !== 'HR') throw new Failure('ACCESS_DENIED')
      return { session, tokenDigest }
    },

    logout: store.remove,
  }
}

export type AuthService = ReturnType<typeof authService>
