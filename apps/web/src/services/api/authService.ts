import type { Credentials } from '../../types/auth'
import type { Session, LoginResponse } from '../../../../../shared/contracts'
import { api } from './apiClient'

export function getSession() {
  return api<Session>('auth/me')
}

export function signIn(credentials: Credentials) {
  return api<LoginResponse>('auth/login', 'POST', credentials)
}

export function signOut() {
  return api<void>('auth/logout', 'POST')
}
