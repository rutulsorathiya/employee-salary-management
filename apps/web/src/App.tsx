import { useQuery } from '@tanstack/react-query'
import { Button, LinearProgress } from '@mui/material'
import { api, client } from './services/api'
import { LoginPage } from './pages/LoginPage'
import type { Session } from '../../../shared/contracts'
export function App() {
  const session = useQuery({
    queryKey: ['session'],
    queryFn: () => api<Session>('auth/me'),
    staleTime: Infinity,
  })
  if (session.isLoading) return <LinearProgress />
  if (!session.data) return <LoginPage />
  return (
    <main>
      ACME Compensation{' '}
      <Button
        onClick={async () => {
          await api('auth/logout', 'POST')
          client.clear()
          location.assign('/')
        }}
      >
        Sign out
      </Button>
    </main>
  )
}
