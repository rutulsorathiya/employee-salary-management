import type { z } from 'zod'
import type { revision } from '../../../../shared/contracts.ts'
import type { SalaryRepository } from '../repositories/salaryRepository.ts'
import { Failure } from '../errors.ts'
import { requireEmployee } from './employeeService.ts'

export function salaryService(repo: SalaryRepository) {
  return {
    revise(id: string, input: z.infer<typeof revision>, actor: string) {
      return repo.withTransaction(async (tx) => {
        const before = requireEmployee(await tx.find(id))
        if (before.version !== input.expectedVersion) throw new Failure('SALARY_VERSION_CONFLICT')
        if (before.salaryMinor === input.newSalaryMinor) throw new Failure('SALARY_UNCHANGED')

        // A concurrent edit can still win between the read and the conditional update.
        const employee = await tx.update(id, input.expectedVersion, input.newSalaryMinor)
        if (!employee) throw new Failure('SALARY_VERSION_CONFLICT')
        const revisionId = await tx.record(before, employee, actor, input.reason)
        return { employee, revisionId }
      })
    },
  }
}

export type SalaryService = ReturnType<typeof salaryService>
