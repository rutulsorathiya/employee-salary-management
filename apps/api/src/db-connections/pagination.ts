import type { z } from 'zod';

import type { Page, pagination } from '../../../../shared/contracts.ts';
import { transaction, type Db } from './postgres.connection.ts';

export async function paginate<T>(
  pool: Db,
  source: string,
  select: string,
  order: string,
  args: string[],
  { page, limit }: z.infer<typeof pagination>,
): Promise<Page<T>> {
  return transaction(pool, async (db) => {
    await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');

    const total = (await db.query('SELECT count(*)::int AS n ' + source, args)).rows[0].n;
    const sql = `SELECT ${select} ${source} ORDER BY ${order} LIMIT $${args.length + 1} OFFSET $${args.length + 2}`;
    const data = (await db.query(sql, [...args, limit, (page - 1) * limit])).rows as T[];

    return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  });
}
