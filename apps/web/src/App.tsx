import { useQuery } from '@tanstack/react-query'
import { Alert, Button, LinearProgress } from '@mui/material'
import { Layers, Users, LogOut } from 'lucide-react'
import { NavLink, Routes, Route, Navigate } from 'react-router-dom'
import { api, client } from './services/api'
import { LoginPage } from './pages/LoginPage'
import { EmployeePage } from './pages/EmployeePage'
import { EmployeesPage } from './pages/EmployeesPage'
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
    <>
      <nav>
        <div>
          <strong className="brand">
            <Layers />
            ACME
          </strong>
          <NavLink to="/employees">
            <Users size={18} /> Employees
          </NavLink>
          <span>{session.data.name}</span>
          <Button
            color="inherit"
            aria-label="Sign out"
            onClick={async () => {
              try {
                await api('auth/logout', 'POST')
              } catch {
                alert('Check your connection and sign out again.')
                return
              }
              client.clear()
              location.assign('/')
            }}
          >
            <LogOut size={18} />
          </Button>
        </div>
      </nav>
      <main className="workspace">
        <Routes>
          <Route path="/" element={<Navigate to="/employees" replace />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/employees/new" element={<EmployeePage />} />
          <Route path="/employees/:id" element={<EmployeePage />} />
          <Route path="/employees/:id/edit" element={<EmployeePage edit />} />
          <Route path="*" element={<Alert severity="info">Page unavailable.</Alert>} />
        </Routes>
      </main>
    </>
  )
}
