import { Suspense } from 'react'
import { useMediaQuery } from '@mui/material'
import { Navigate, Outlet } from 'react-router-dom'

import { RouteSkeleton } from '../components/PageSkeletons'
import { useAuth } from '../context/AuthContext'
import { useToastActions } from '../context/ToastContext'
import { formError } from '../utils/formError'
import { Sidebar } from './Sidebar'

export function MainLayout() {
  const { notify, close } = useToastActions()
  const { user, logout } = useAuth()
  const desktop = useMediaQuery('(min-width: 1024px)')

  if (!user) return <Navigate to="/login" replace />

  async function signOut() {
    try {
      await logout()
      close()
    } catch (error) {
      notify(formError(error))
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        key={desktop ? 'desktop' : 'mobile'}
        desktop={desktop}
        user={user}
        onSignOut={signOut}
      />
      <main className="workspace">
        <Suspense fallback={<RouteSkeleton />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
