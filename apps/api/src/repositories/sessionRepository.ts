import type { Session } from '../../../../shared/contracts.ts'
import { transaction, type Db } from '../database.ts'

type Account = Omit<Session, 'csrfToken'> & { passwordHash: string }

export function sessionRepository(pool: Db) {
  return {
    async user(email: string): Promise<Account | undefined> {
      const result = await pool.query<Account>(
        'SELECT id, email, name, role, password_hash AS "passwordHash" FROM users WHERE email=$1',
        [email],
      )
      return result.rows[0]
    },

    replace(
      previousDigest: string,
      digest: string,
      userId: string,
      csrf: string,
      lifetimeSeconds: number,
    ) {
      return transaction(pool, async (db) => {
        await db.query('DELETE FROM sessions WHERE token_digest=$1 OR expires_at<=now()', [
          previousDigest,
        ])
        await db.query(
          `INSERT INTO sessions (token_digest, user_id, csrf_token, expires_at)
           VALUES ($1, $2, $3, now() + make_interval(secs => $4))`,
          [digest, userId, csrf, lifetimeSeconds],
        )
      })
    },

    async find(digest: string): Promise<Session | undefined> {
      const result = await pool.query<Session>(
        `SELECT u.id, u.email, u.name, u.role, s.csrf_token AS "csrfToken"
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_digest = $1 AND s.expires_at > now()`,
        [digest],
      )
      return result.rows[0]
    },

    async remove(digest: string) {
      await pool.query('DELETE FROM sessions WHERE token_digest=$1', [digest])
    },
  }
}

export type SessionRepository = ReturnType<typeof sessionRepository>
