import type { z } from 'zod';

import type { pagination, revision } from '../../../../../shared/contracts.ts';
import type { SalaryRepository } from './salary.repository.ts';
import { Failure } from '../../errors.ts';
import { requireEmployee } from '../employee/employee.service.ts';

export function salaryService(repo: SalaryRepository) {
  return {
    async history(id: string, query: z.infer<typeof pagination>) {
      const result = await repo.history(id, query);

      if (!result) throw new Failure('EMPLOYEE_NOT_FOUND');

      return result;
    },

    revise(id: string, input: z.infer<typeof revision>, actor: string) {
      return repo.withTransaction(async (tx) => {
        const before = requireEmployee(await tx.find(id));

        if (before.version !== input.expectedVersion) throw new Failure('SALARY_VERSION_CONFLICT');
        if (before.salaryMinor === input.newSalaryMinor) throw new Failure('SALARY_UNCHANGED');

        // A concurrent edit can still win between the read and the conditional update.
        const employee = await tx.update(id, input.expectedVersion, input.newSalaryMinor);

        if (!employee) throw new Failure('SALARY_VERSION_CONFLICT');

        const revisionId = await tx.record(before, employee, actor, input.reason);

        return { employee, revisionId };
      });
    },
  };
}

export type SalaryService = ReturnType<typeof salaryService>;
