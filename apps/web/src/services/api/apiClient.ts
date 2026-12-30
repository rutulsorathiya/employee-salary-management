import type { BrowserSession } from '../../types/auth'
import { sessionKey } from '../../constants/queryKeys'
import { client, clearSession } from '../queryClient'

const apiOrigin = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3100'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(
  path: string,
  method: 'GET' | 'POST' | 'PATCH' = 'GET',
  body?: unknown,
): Promise<T> {
  const session = client.getQueryData<BrowserSession>(sessionKey)
  const hasBody = method !== 'GET' && body !== undefined

  const response = await fetch(apiOrigin + '/api/' + path, {
    credentials: 'include',
    method,
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
    headers: {
      ...(session?.accessToken && path !== 'auth/login'
        ? { Authorization: 'Bearer ' + session.accessToken }
        : {}),
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      ...(method !== 'GET' && session ? { 'X-CSRF-Token': session.csrfToken } : {}),
    },
  })

  if (response.status === 204) return undefined as T

  const data = await response.json()

  if (!response.ok) {
    if (response.status === 401 && path !== 'auth/login' && path !== 'auth/me') {
      clearSession()
    }

    const retryAfter = response.headers.get('Retry-After')

    if (response.status === 429 && retryAfter)
      throw new ApiError(429, 'Too many requests. Retry in ' + retryAfter + ' seconds.')

    throw new ApiError(response.status, data.message)
  }

  return data
}
