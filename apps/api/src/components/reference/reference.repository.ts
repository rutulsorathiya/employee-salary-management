import type { Country, Department } from '../../../../../shared/contracts.ts';
import type { Db } from '../../db-connections/postgres.connection.ts';

export function referenceRepository(pool: Db) {
  return {
    async countries() {
      return (await pool.query<Country>('SELECT code,name FROM countries ORDER BY name')).rows;
    },

    async departments() {
      return (await pool.query<Department>('SELECT id,name FROM departments ORDER BY name')).rows;
    },
  };
}

export type ReferenceRepository = ReturnType<typeof referenceRepository>;
