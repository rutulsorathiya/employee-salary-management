import { createHash, randomBytes } from 'node:crypto';
import type { z } from 'zod';

import type { login, LoginResponse } from '../../../../../shared/contracts.ts';
import type { SessionRepository } from './session.repository.ts';
import { sessionTokens } from '../../security/jwt.ts';
import { verifyPassword } from '../../security/password.ts';
import { Failure } from '../../errors.ts';

const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export const refreshSeconds = 7 * 24 * 60 * 60;

export function authService(store: SessionRepository, secret: string | undefined) {
  const tokens = sessionTokens(secret);

  async function activeSession(tokenDigest: string) {
    const session = await store.find(tokenDigest);

    if (!session) throw new Failure('SESSION_REQUIRED');
    if (session.role !== 'HR') throw new Failure('ACCESS_DENIED');

    return session;
  }

  return {
    async login(input: z.infer<typeof login>, previousToken: string) {
      const user = await store.user(input.email);
      const valid = await verifyPassword(input.password, user?.passwordHash);

      if (!user || !valid) throw new Failure('INVALID_CREDENTIALS');

      const { id, name, email, role } = user;

      if (role !== 'HR') throw new Failure('ACCESS_DENIED');

      const refreshToken = randomBytes(32).toString('hex');
      const sid = digest(refreshToken);
      const accessToken = await tokens.issue(id, sid);
      const csrfToken = randomBytes(32).toString('hex');

      await store.replace(digest(previousToken), sid, id, csrfToken, refreshSeconds);

      const response: LoginResponse = { id, name, email, role, csrfToken, accessToken };

      return { refreshToken, response };
    },

    async refresh(refreshToken: unknown): Promise<LoginResponse> {
      if (typeof refreshToken !== 'string' || !/^[a-f0-9]{64}$/.test(refreshToken))
        throw new Failure('SESSION_REQUIRED');

      const sid = digest(refreshToken);
      const session = await activeSession(sid);
      const accessToken = await tokens.issue(session.id, sid);

      return { ...session, accessToken };
    },

    async authenticate(token: string) {
      const claims = await tokens.verify(token);

      if (!claims) throw new Failure('SESSION_REQUIRED');

      const session = await activeSession(claims.sid);

      if (session.id !== claims.id) throw new Failure('SESSION_REQUIRED');

      return { session, tokenDigest: claims.sid };
    },

    logout: store.remove,
  };
}

export type AuthService = ReturnType<typeof authService>;
