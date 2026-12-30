import type { Country, Department } from '../../../../../shared/contracts'
import { api } from './apiClient'

export async function getReferences() {
  const [countries, departments] = await Promise.all([
    api<Country[]>('countries'),
    api<Department[]>('departments'),
  ])

  return { countries, departments }
}
