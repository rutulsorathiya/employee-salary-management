import { lazy, type ReactElement } from 'react'
import { Alert } from '@mui/material'
import { Routes, Route, Navigate } from 'react-router-dom'

import { ToastProvider } from './context/ToastContext'
import { AuthProvider } from './context/AuthContext'
import { MainLayout } from './layouts/MainLayout'
import { LoginPage } from './pages/LoginPage'

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)

const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
)

const EmployeePage = lazy(() =>
  import('./pages/EmployeePage').then((m) => ({ default: m.EmployeePage })),
)

const EmployeesPage = lazy(() =>
  import('./pages/EmployeesPage').then((m) => ({ default: m.EmployeesPage })),
)

function page(title: string, content: ReactElement) {
  return (
    <>
      <title>{title + ' | Employee Salary Management'}</title>
      {content}
    </>
  )
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={page('HR Sign In', <LoginPage />)} />
          <Route element={<MainLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={page('Dashboard', <DashboardPage />)} />
            <Route path="/analytics" element={page('Pay Analytics', <AnalyticsPage />)} />

            <Route path="/employees" element={page('Employees', <EmployeesPage />)} />
            <Route path="/employees/new" element={page('Add Employee', <EmployeePage />)} />
            <Route
              path="/employees/:id"
              element={page('Employee Profile & Salary History', <EmployeePage />)}
            />
            <Route
              path="/employees/:id/edit"
              element={page('Edit Employee Profile', <EmployeePage edit />)}
            />

            <Route
              path="*"
              element={page('Page Unavailable', <Alert severity="info">Page unavailable.</Alert>)}
            />
          </Route>
        </Routes>
      </AuthProvider>
    </ToastProvider>
  )
}
