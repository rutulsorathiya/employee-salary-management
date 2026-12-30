import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import type { Country, Department } from '../../../../shared/contracts'
export function useReferences() {
  return useQuery({
    queryKey: ['references'],
    staleTime: Infinity,
    queryFn: async () => {
      const [countries, departments] = await Promise.all([
        api<Country[]>('countries'),
        api<Department[]>('departments'),
      ])
      return { countries, departments }
    },
  })
}
