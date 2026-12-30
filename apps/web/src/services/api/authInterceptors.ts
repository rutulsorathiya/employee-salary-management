import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

import type { LoginResponse } from '../../../../../shared/contracts'
import { sessionKey } from '../../constants/queryKeys'
import { client, clearSession } from '../queryClient'
import { ApiError, normalizeApiError } from './apiError'

type SessionRequest = InternalAxiosRequestConfig & {
  sessionId?: string
  retried?: boolean
}

function currentSession() {
  return client.getQueryData<LoginResponse | null>(sessionKey)
}

function attachSession(config: SessionRequest) {
  const session = currentSession()

  if (session) {
    config.sessionId = session.csrfToken
    config.headers.set('Authorization', 'Bearer ' + session.accessToken)

    if (config.method !== 'get') config.headers.set('X-CSRF-Token', session.csrfToken)
  }

  return config
}

export function installAuthInterceptors(
  protectedClient: AxiosInstance,
  refreshSession: () => Promise<LoginResponse>,
) {
  protectedClient.interceptors.request.use(attachSession, undefined, { synchronous: true })

  protectedClient.interceptors.response.use(undefined, async (error: unknown) => {
    const config: SessionRequest | undefined = axios.isAxiosError(error) ? error.config : undefined
    const failure = normalizeApiError(error)
    const session = currentSession()

    if (
      failure.status !== 401 ||
      !session ||
      !config ||
      config.sessionId !== session.csrfToken ||
      config.signal?.aborted
    )
      throw failure

    if (config.retried) {
      clearSession()
      throw failure
    }

    // A slower 401 can arrive after another request has already renewed the token.
    if (config.headers.get('Authorization') === 'Bearer ' + session.accessToken) {
      try {
        const renewed = await refreshSession()

        // Never replay a write after logout or a different login in another tab.
        if (
          currentSession()?.csrfToken !== session.csrfToken ||
          renewed.csrfToken !== session.csrfToken
        )
          throw new ApiError(401, 'Session changed')

        client.setQueryData(sessionKey, renewed)
      } catch (error) {
        const reason = normalizeApiError(error)

        if (reason.status === 401 && currentSession()?.csrfToken === session.csrfToken)
          clearSession()

        throw reason
      }
    }

    config.retried = true

    return protectedClient.request(config)
  })
}
