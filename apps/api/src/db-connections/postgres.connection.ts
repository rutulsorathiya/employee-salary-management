import pg from 'pg';

export function database(url = process.env.DATABASE_URL) {
  if (!url) throw Error('Set DATABASE_URL before connecting');

  const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: 5000 });

  pool.on('error', (error: NodeJS.ErrnoException) => {
    console.error('Idle PostgreSQL connection failed', { code: error.code });
  });

  return pool;
}

export type Db = pg.Pool;

export async function transaction<T>(pool: Db, work: (db: pg.PoolClient) => Promise<T>) {
  const client = await pool.connect();
  let discard = false;

  try {
    await client.query('BEGIN');

    const result = await work(client);

    await client.query('COMMIT');

    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Keep the original error and never reuse a connection with uncertain transaction state.
      discard = true;
      console.error('PostgreSQL rollback failed, discarding connection');
    }

    throw err;
  } finally {
    client.release(discard);
  }
}
