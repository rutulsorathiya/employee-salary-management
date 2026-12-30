import { Suspense } from 'react'
import { Button, LinearProgress } from '@mui/material'
import { LayoutDashboard, ChartColumn, Layers, Users, LogOut } from 'lucide-react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

export function MainLayout() {
  const { user, logout } = useAuth()

  if (!user) return <Navigate to="/login" replace />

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

          <span>{user.name}</span>
          <Button
            color="inherit"
            aria-label="Sign out"
            onClick={async () => {
              try {
                await logout()
              } catch (error) {
                alert((error as Error).message)
              }
            }}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </Button>
        </div>
      </nav>

      <main className="workspace">
        <Suspense fallback={<LinearProgress />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  )
}
