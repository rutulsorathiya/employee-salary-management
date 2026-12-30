import pg from 'pg';

export function database(url = process.env.DATABASE_URL) {
  if (!url) throw Error('Set DATABASE_URL before connecting');

  return new pg.Pool({ connectionString: url, connectionTimeoutMillis: 5000 });
}

export type Db = pg.Pool;

export async function transaction<T>(pool: Db, work: (db: pg.PoolClient) => Promise<T>) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await work(client);

    await client.query('COMMIT');

    return result;
  } catch (err) {
    await client.query('ROLLBACK');

    throw err;
  } finally {
    client.release();
  }
}
