import type { Credentials } from '../../types/auth'
import type { LoginResponse } from '../../../../../shared/contracts'
import { apiClient, protectedClient, refreshSession } from './apiClient'

export function getSession() {
  return refreshSession()
}

export async function signIn(credentials: Credentials) {
  const { data } = await apiClient.post<LoginResponse>('/auth/login', credentials)

  return data
}

export async function signOut() {
  await protectedClient.post<void>('/auth/logout', undefined, { withCredentials: true })
}
