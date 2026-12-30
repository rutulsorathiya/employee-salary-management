import type { z } from 'zod'

import type {
  Employee,
  Page,
  Revision,
  createEmployee,
  profile,
  revision,
} from '../../../../../shared/contracts'
import { protectedClient } from './apiClient'

export async function getEmployees(query: string, signal?: AbortSignal) {
  const { data } = await protectedClient.get<Page<Employee>>('/employees?' + query, { signal })

  return data
}

export async function getEmployee(id: string, signal?: AbortSignal) {
  const { data } = await protectedClient.get<Employee>('/employees/' + id, { signal })

  return data
}

export async function addEmployee(payload: z.infer<typeof createEmployee>) {
  const { data } = await protectedClient.post<Employee>('/employees', payload)

  return data
}

export async function updateEmployee(id: string, payload: z.infer<typeof profile>) {
  const { data } = await protectedClient.patch<Employee>('/employees/' + id, payload)

  return data
}

export async function getSalaryHistory(id: string, page: number, signal?: AbortSignal) {
  const { data } = await protectedClient.get<Page<Revision>>(
    '/employees/' + id + '/salary-history',
    { params: { page }, signal },
  )

  return data
}

export async function reviseSalary(id: string, payload: z.infer<typeof revision>) {
  const { data } = await protectedClient.patch<{ employee: Employee; revisionId: string }>(
    '/employees/' + id + '/salary',
    payload,
  )

  return data
}
