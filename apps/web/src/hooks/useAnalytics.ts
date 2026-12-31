import { useQuery } from '@tanstack/react-query'

import { employeeKeys } from '../constants/queryKeys'
import { getAnalytics, getDashboard } from '../services/api/analyticsService'

export function useDashboard() {
  return useQuery({
    queryKey: employeeKeys.dashboard,
    queryFn: ({ signal }) => getDashboard(signal),
  })
}

export function useAnalytics(query: string) {
  return useQuery({
    queryKey: employeeKeys.analytics(query),
    queryFn: ({ signal }) => getAnalytics(query, signal),
  })
}
