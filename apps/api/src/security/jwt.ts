import { randomUUID } from 'node:crypto';
import { errors, jwtVerify, SignJWT } from 'jose';

const issuer = 'acme-salary-api';
const audience = 'acme-hr';
const algorithm = 'HS256';
export const lifetimeSeconds = 8 * 60 * 60;

export function sessionTokens(secret: string | undefined) {
  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error('JWT_SECRET must be 32 random bytes encoded as 64 hexadecimal characters');
  }

  const key = Buffer.from(secret, 'hex');

  return {
    issue(userId: string, now = new Date()) {
      const issuedAt = Math.floor(now.getTime() / 1000);

      return new SignJWT({})
        .setProtectedHeader({ alg: algorithm, typ: 'JWT' })
        .setSubject(userId)
        .setIssuer(issuer)
        .setAudience(audience)
        .setJti(randomUUID())
        .setIssuedAt(issuedAt)
        .setExpirationTime(issuedAt + lifetimeSeconds)
        .sign(key);
    },

    async verify(token: string, now = new Date()) {
      if (!token) return null;

      try {
        const { payload } = await jwtVerify(token, key, {
          algorithms: [algorithm],
          typ: 'JWT',
          issuer,
          audience,
          requiredClaims: ['sub', 'jti', 'iat', 'exp'],
          maxTokenAge: lifetimeSeconds,
          currentDate: now,
        });

        return payload.sub ?? null;
      } catch (error) {
        if (error instanceof errors.JOSEError) return null;

        throw error;
      }
    },
  };
}
