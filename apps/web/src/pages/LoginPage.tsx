import { useState } from 'react'
import { Button, TextField } from '@mui/material'
import { Layers } from 'lucide-react'
import { Navigate } from 'react-router-dom'

import { login as loginSchema } from '../../../../shared/contracts'
import { useFormErrors } from '../hooks/useFormErrors'
import { formError } from '../utils/formError'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { user, login } = useAuth()

  const { field, report, notify } = useFormErrors()
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  return (
    <main className="login">
      <form
        noValidate
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault()

          const input = loginSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)))

          if (!input.success) {
            report(input.error, e.currentTarget)
            return
          }

          setBusy(true)

          try {
            await login(input.data)
            notify('Signed in successfully.', 'success')
          } catch (err) {
            notify(formError(err))
            setBusy(false)
          }
        }}
      >
        <strong className="brand">
          <Layers />
          ACME
        </strong>

        <h1>HR sign in</h1>
        <p>Manage employee compensation and salary history.</p>

        <TextField
          label="Work email"
          {...field('email')}
          type="email"
          required
          autoComplete="username"
        />
        <TextField
          label="Password"
          {...field('password')}
          type="password"
          required
          autoComplete="current-password"
        />

        <Button type="submit" variant="contained" disabled={busy}>
          Sign in
        </Button>
      </form>
    </main>
  )
}
