import type {
  Dashboard,
  RevisionMonth,
  Summary,
  Distribution,
} from '../../../../../shared/contracts'
import { protectedClient } from './apiClient'

type Breakdown = { country?: string; departmentId?: string; summary: Summary }

export async function getAnalytics(query: string, signal?: AbortSignal) {
  const currency = new URLSearchParams(query).get('currency')

  const [summary, countries, departments, trends, distribution] = await Promise.all([
    protectedClient.get<Summary>('/analytics/summary?' + query, { signal }),
    protectedClient.get<Breakdown[]>('/analytics/countries?' + query, { signal }),
    protectedClient.get<Breakdown[]>('/analytics/departments?' + query, { signal }),
    protectedClient.get<RevisionMonth[]>('/analytics/revision-trends?' + query, { signal }),
    currency
      ? protectedClient.get<Distribution>('/analytics/distribution?' + query, { signal })
      : undefined,
  ])

  return {
    summary: summary.data,
    countries: countries.data,
    departments: departments.data,
    trends: trends.data,
    distribution: distribution?.data,
  }
}

export async function getDashboard(signal: AbortSignal) {
  const response = await protectedClient.get<Dashboard>('/analytics/dashboard', { signal })

  return response.data
}
