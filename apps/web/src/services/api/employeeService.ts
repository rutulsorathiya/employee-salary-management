import type { z } from 'zod'

import type {
  Employee,
  Page,
  Revision,
  createEmployee,
  profile,
  revision,
} from '../../../../../shared/contracts'
import { api } from './apiClient'

export function getEmployees(query: string) {
  return api<Page<Employee>>('employees?' + query)
}

export function getEmployee(id: string) {
  return api<Employee>('employees/' + id)
}

export function addEmployee(payload: z.infer<typeof createEmployee>) {
  return api<Employee>('employees', 'POST', payload)
}

export function updateEmployee(id: string, payload: z.infer<typeof profile>) {
  return api<Employee>('employees/' + id, 'PATCH', payload)
}

export function getSalaryHistory(id: string, page: number) {
  return api<Page<Revision>>('employees/' + id + '/salary-history?page=' + page)
}

export function reviseSalary(id: string, payload: z.infer<typeof revision>) {
  return api<{ employee: Employee; revisionId: string }>(
    'employees/' + id + '/salary',
    'PATCH',
    payload,
  )
}
