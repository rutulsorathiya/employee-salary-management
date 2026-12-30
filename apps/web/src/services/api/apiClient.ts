import type { LoginResponse } from '../../../../../shared/contracts'
import { sessionKey } from '../../constants/queryKeys'
import { client, clearSession } from '../queryClient'

const apiOrigin = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3100'

export class ApiError extends Error {
  status: number
  field?: string

  constructor(status: number, message: string, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}

type Method = 'GET' | 'POST' | 'PATCH'

function currentSession() {
  return client.getQueryData<LoginResponse | null>(sessionKey)
}

async function request<T>(
  path: string,
  method: Method,
  body?: unknown,
  session?: LoginResponse | null,
): Promise<T> {
  const hasBody = method !== 'GET' && body !== undefined

  const response = await fetch(apiOrigin + '/api/' + path, {
    credentials: ['auth/login', 'auth/refresh', 'auth/logout'].includes(path) ? 'include' : 'omit',
    method,
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
    headers: {
      ...(session && { Authorization: 'Bearer ' + session.accessToken }),
      ...(hasBody && { 'Content-Type': 'application/json' }),
      ...(method !== 'GET' && session && { 'X-CSRF-Token': session.csrfToken }),
    },
  })

  if (response.status === 204) return undefined as T

  const data = await response.json()

  if (!response.ok) {
    const retryAfter = response.headers.get('Retry-After')

    if (response.status === 429 && retryAfter)
      throw new ApiError(429, 'Too many requests. Retry in ' + retryAfter + ' seconds.')

    throw new ApiError(response.status, data.message, data.field)
  }

  return data
}

let refreshing: Promise<LoginResponse> | undefined

export function refreshSession() {
  refreshing ??= request<LoginResponse>('auth/refresh', 'POST').finally(() => {
    refreshing = undefined
  })

  return refreshing
}

function unauthorized(error: unknown) {
  return error instanceof ApiError && error.status === 401
}

export async function api<T>(path: string, method: Method = 'GET', body?: unknown): Promise<T> {
  if (path === 'auth/login') return request<T>(path, method, body)

  const session = currentSession()

  try {
    return await request<T>(path, method, body, session)
  } catch (error) {
    if (!unauthorized(error) || !session) throw error
  }

  // A slower 401 may arrive after another request already renewed this session.
  const current = currentSession()

  if (current?.csrfToken !== session.csrfToken) throw new ApiError(401, 'Session changed')

  try {
    const renewed = current.accessToken === session.accessToken ? await refreshSession() : current

    // Never replay a write after logout or a different login in another tab.
    if (
      currentSession()?.csrfToken !== session.csrfToken ||
      renewed.csrfToken !== session.csrfToken
    )
      throw new ApiError(401, 'Session changed')

    client.setQueryData(sessionKey, renewed)

    return await request<T>(path, method, body, renewed)
  } catch (error) {
    if (unauthorized(error) && currentSession()?.csrfToken === session.csrfToken) clearSession()

    throw error
  }
}
