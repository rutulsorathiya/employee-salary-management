import type { Summary, Distribution } from '../../../../../shared/contracts'
import { api } from './apiClient'

type Breakdown = { country?: string; departmentId?: string; summary: Summary }

export async function getAnalytics(query: string, detail: boolean) {
  const currency = new URLSearchParams(query).get('currency')

  const [summary, countries, departments, distribution] = await Promise.all([
    api<Summary>('analytics/summary?' + query),
    api<Breakdown[]>('analytics/countries?' + query),
    detail ? api<Breakdown[]>('analytics/departments?' + query) : [],
    currency ? api<Distribution>('analytics/distribution?' + query) : undefined,
  ])

  return { summary, countries, departments, distribution }
}
