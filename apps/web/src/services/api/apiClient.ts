import axios from 'axios'

import type { LoginResponse } from '../../../../../shared/contracts'
import { normalizeApiError } from './apiError'
import { installAuthInterceptors } from './authInterceptors'

const apiOrigin = import.meta.env.VITE_API_ORIGIN || 'http://localhost:3100'
const config = {
  baseURL: apiOrigin === '/' ? '/api' : apiOrigin + '/api',
  timeout: 10_000,
  headers: { Accept: 'application/json' },
}

export const apiClient = axios.create({ ...config, withCredentials: true })
export const protectedClient = axios.create(config)

apiClient.interceptors.response.use(undefined, (error: unknown) => {
  throw normalizeApiError(error)
})

let refreshing: Promise<LoginResponse> | undefined

export function refreshSession() {
  refreshing ??= apiClient
    .post<LoginResponse>('/auth/refresh')
    .then(({ data }) => data)
    .finally(() => {
      refreshing = undefined
    })

  return refreshing
}

installAuthInterceptors(protectedClient, refreshSession)
