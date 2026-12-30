import { createContext, useContext, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button } from '@mui/material'

import { SessionSkeleton } from '../components/PageSkeletons'
import type { Credentials, CurrentUser } from '../types/auth'
import { sessionKey } from '../constants/queryKeys'
import { getSession, signIn, signOut } from '../services/api/authService'
import { ApiError } from '../services/api/apiError'
import { clearSession, client } from '../services/queryClient'

type Auth = {
  user: CurrentUser | null
  login: (credentials: Credentials) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<Auth | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)

  if (!auth) throw new Error('useAuth requires AuthProvider')

  return auth
}

async function login(credentials: Credentials) {
  client.setQueryData(sessionKey, await signIn(credentials))
}

async function logout() {
  try {
    await signOut()
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 401)) throw error
  }

  clearSession()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: getSession,
    staleTime: Infinity,
  })

  if (session.isLoading) return <SessionSkeleton />

  if (session.error && !(session.error instanceof ApiError && session.error.status === 401)) {
    return (
      <Alert
        severity="error"
        action={<Button onClick={() => void session.refetch()}>Retry</Button>}
      >
        {session.error.message}
      </Alert>
    )
  }

  const data = session.data
  const user = data ? { id: data.id, name: data.name, email: data.email, role: data.role } : null

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}
