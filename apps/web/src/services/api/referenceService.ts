import type { Country, Department } from '../../../../../shared/contracts'
import { protectedClient } from './apiClient'

export async function getReferences(signal?: AbortSignal) {
  const [countries, departments] = await Promise.all([
    protectedClient.get<Country[]>('/countries', { signal }),
    protectedClient.get<Department[]>('/departments', { signal }),
  ])

  return { countries: countries.data, departments: departments.data }
}
