import { lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, LinearProgress } from '@mui/material'

import './analytics.css'
import { LayoutDashboard, ChartColumn, Layers, Users, LogOut } from 'lucide-react'
import { NavLink, Routes, Route, Navigate } from 'react-router-dom'
import { api, ApiError, clearSession } from './services/api'
import { LoginPage } from './pages/LoginPage'

import type { Session } from '../../../shared/contracts'
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
)
const EmployeePage = lazy(() =>
  import('./pages/EmployeePage').then((m) => ({ default: m.EmployeePage })),
)
const EmployeesPage = lazy(() =>
  import('./pages/EmployeesPage').then((m) => ({ default: m.EmployeesPage })),
)
export function App() {
  const session = useQuery({
    queryKey: ['session'],
    queryFn: () => api<Session>('auth/me'),
    staleTime: Infinity,
  })
  if (session.isLoading) return <LinearProgress />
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
  if (!session.data)
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  return (
    <>
      <nav>
        <div>
          <strong className="brand">
            <Layers />
            ACME
          </strong>
          <NavLink to="/dashboard">
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink to="/employees">
            <Users size={18} /> Employees
          </NavLink>
          <NavLink to="/analytics">
            <ChartColumn size={18} />
            Analytics
          </NavLink>
          <span>{session.data.name}</span>
          <Button
            color="inherit"
            aria-label="Sign out"
            onClick={async () => {
              try {
                await api('auth/logout', 'POST')
              } catch (error) {
                if (!(error instanceof ApiError && error.status === 401)) {
                  alert((error as Error).message)
                  return
                }
              }
              clearSession()
            }}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </Button>
        </div>
      </nav>
      <main className="workspace">
        <Suspense fallback={<LinearProgress />}>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<AnalyticsPage />} />
            <Route path="/analytics" element={<AnalyticsPage detail />} />
            <Route path="/login" element={<Navigate to="/dashboard" replace />} />
            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/employees/new" element={<EmployeePage />} />
            <Route path="/employees/:id" element={<EmployeePage />} />
            <Route path="/employees/:id/edit" element={<EmployeePage edit />} />
            <Route path="*" element={<Alert severity="info">Page unavailable.</Alert>} />
          </Routes>
        </Suspense>
      </main>
    </>
  )
}
