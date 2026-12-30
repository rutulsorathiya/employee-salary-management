import type { Summary, Distribution } from '../../../../../shared/contracts'
import { protectedClient } from './apiClient'

type Breakdown = { country?: string; departmentId?: string; summary: Summary }

export async function getAnalytics(query: string, detail: boolean, signal?: AbortSignal) {
  const currency = new URLSearchParams(query).get('currency')

  const [summary, countries, departments, distribution] = await Promise.all([
    protectedClient.get<Summary>('/analytics/summary?' + query, { signal }),
    protectedClient.get<Breakdown[]>('/analytics/countries?' + query, { signal }),
    detail
      ? protectedClient.get<Breakdown[]>('/analytics/departments?' + query, { signal })
      : undefined,
    currency
      ? protectedClient.get<Distribution>('/analytics/distribution?' + query, { signal })
      : undefined,
  ])

  return {
    summary: summary.data,
    countries: countries.data,
    departments: departments?.data ?? [],
    distribution: distribution?.data,
  }
}
