import { useQuery } from '@tanstack/react-query'

import { employeeKeys } from '../constants/queryKeys'
import { getAnalytics } from '../services/api/analyticsService'

export function useAnalytics(query: string, detail: boolean) {
  return useQuery({
    queryKey: employeeKeys.analytics(query, detail),
    queryFn: ({ signal }) => getAnalytics(query, detail, signal),
  })
}
