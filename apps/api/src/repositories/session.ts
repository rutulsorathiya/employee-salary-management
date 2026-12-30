import type { Db } from '../database.ts'
import type { Session } from '../../../../shared/contracts.ts'
export function sessions(db: Db) {
  return {
    async user(email: string) {
      return (
        await db.query<{ id: string; password_hash: string }>(
          'SELECT id,password_hash FROM users WHERE email=$1',
          [email],
        )
      ).rows[0]
    },
    async start(digest: string, userId: string, csrf: string, lifetimeSeconds: number) {
      await db.query('INSERT INTO sessions VALUES($1,$2,$3,now()+make_interval(secs => $4))', [
        digest,
        userId,
        csrf,
        lifetimeSeconds,
      ])
    },
    async find(digest: string) {
      return (
        await db.query<Session>(
          `SELECT u.id,u.email,u.name,u.role,s.csrf_token AS "csrfToken" FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_digest=$1 AND s.expires_at>now()`,
          [digest],
        )
      ).rows[0]
    },
    async remove(digest: string) {
      await db.query('DELETE FROM sessions WHERE token_digest=$1 OR expires_at<=now()', [digest])
    },
  }
}
