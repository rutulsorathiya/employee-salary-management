import { QueryClient } from '@tanstack/react-query'
import type { Session } from '../../../../shared/contracts'
export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const session = client.getQueryData<Session>(['session'])
  const response = await fetch('/api/' + path, {
    method,
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session?.csrfToken ?? '' },
  })
  if (response.status === 204) return undefined as T
  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401 && path !== 'auth/login' && path !== 'auth/me') {
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'session' })
      client.setQueryData(['session'], null)
    }
    throw new ApiError(response.status, data.message)
  }
  return data
}
