import { readFile } from 'node:fs/promises';

import { transaction, type Db } from '../src/db-connections/postgres.connection.ts';
import { hashPassword } from '../src/security/password.ts';

const sql = (name: string) => readFile(new URL(name, import.meta.url), 'utf8');

export async function setup(db: Db, password: string) {
  return transaction(db, async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(943671)');
    await client.query('CREATE TABLE IF NOT EXISTS migrations(version text PRIMARY KEY)');

    for (const file of [
      '001.sql',
      'seed.sql',
      '002-employee-id.sql',
      '003-inactive-employees.sql',
      '004-salary-history.sql',
    ]) {
      const applied = await client.query('INSERT INTO migrations VALUES($1) ON CONFLICT DO NOTHING', [file]);

      if (!applied.rowCount) continue;

      if (file === 'seed.sql' && password !== '123456' && password.length < 12)
        throw Error('Use the local demo default or a custom password of at least 12 characters.');

      await client.query(await sql(file));

      if (file === 'seed.sql') {
        await client.query("INSERT INTO users(email,name,password_hash) VALUES('hr@example.com','HR Manager',$1)", [
          await hashPassword(password),
        ]);

        const { rows } = await client.query(
          "SELECT count(*)::int AS n FROM employees e JOIN salary_revisions r ON r.employee_id=e.id AND r.kind='INITIAL' AND e.salary_minor=r.new_salary_minor AND e.currency=r.currency",
        );

        if (rows[0].n !== 10000) throw Error('Unexpected seed size');
      }
    }
  });
}
