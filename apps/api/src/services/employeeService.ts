import type { z } from 'zod'
import type { Employee, pagination, profile } from '../../../../shared/contracts.ts'
import type { EmployeeRepository } from '../repositories/employeeRepository.ts'
import { Failure } from '../errors.ts'

export function requireEmployee(employee: Employee | undefined) {
  if (!employee) throw new Failure('EMPLOYEE_NOT_FOUND')
  return employee
}

export function employeeService(repo: EmployeeRepository) {
  async function find(id: string) {
    return requireEmployee(await repo.find(id))
  }
  return {
    find,
    list: repo.list,
    create: repo.create,
    async history(id: string, query: z.infer<typeof pagination>) {
      await find(id)
      return repo.history(id, query)
    },
    async update(id: string, input: z.infer<typeof profile>) {
      const employee = await repo.update(id, input)
      if (employee) return employee
      await find(id)
      throw new Failure('PROFILE_VERSION_CONFLICT')
    },
  }
}

export type EmployeeService = ReturnType<typeof employeeService>
