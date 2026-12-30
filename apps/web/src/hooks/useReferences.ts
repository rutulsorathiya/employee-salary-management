import { useQuery } from '@tanstack/react-query'

import { referencesKey } from '../constants/queryKeys'
import { getReferences } from '../services/api/referenceService'

export function useReferences() {
  return useQuery({
    queryKey: referencesKey,
    staleTime: Infinity,
    queryFn: ({ signal }) => getReferences(signal),
  })
}
