import { lazy } from 'react'
import { Alert } from '@mui/material'
import { Routes, Route, Navigate } from 'react-router-dom'

import { ToastProvider } from './context/ToastContext'
import { AuthProvider } from './context/AuthContext'
import { MainLayout } from './layouts/MainLayout'
import { LoginPage } from './pages/LoginPage'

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
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<AnalyticsPage />} />
            <Route path="/analytics" element={<AnalyticsPage detail />} />

            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/employees/new" element={<EmployeePage />} />
            <Route path="/employees/:id" element={<EmployeePage />} />
            <Route path="/employees/:id/edit" element={<EmployeePage edit />} />

            <Route path="*" element={<Alert severity="info">Page unavailable.</Alert>} />
          </Route>
        </Routes>
      </AuthProvider>
    </ToastProvider>
  )
}
