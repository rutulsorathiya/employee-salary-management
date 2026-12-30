import { Suspense } from 'react'
import { Button } from '@mui/material'
import { LayoutDashboard, ChartColumn, Layers, Users, LogOut } from 'lucide-react'
import { NavLink, Navigate, Outlet } from 'react-router-dom'

import { RouteSkeleton } from '../components/PageSkeletons'
import { useToast } from '../context/ToastContext'
import { formError } from '../utils/formError'
import { useAuth } from '../context/AuthContext'

export function MainLayout() {
  const notify = useToast()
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
                notify('Signed out.', 'success')
              } catch (error) {
                notify(formError(error))
              }
            }}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </Button>
        </div>
      </nav>

      <main className="workspace">
        <Suspense fallback={<RouteSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
    </>
  )
}
