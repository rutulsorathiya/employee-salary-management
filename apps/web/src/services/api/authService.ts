import type { Credentials } from '../../types/auth'
import type { LoginResponse } from '../../../../../shared/contracts'
import { api, refreshSession } from './apiClient'

export function getSession() {
  return refreshSession()
}

export function signIn(credentials: Credentials) {
  return api<LoginResponse>('auth/login', 'POST', credentials)
}

export function signOut() {
  return api<void>('auth/logout', 'POST')
}
