import { useState } from 'react'
import { Alert, Button, TextField } from '@mui/material'
import { Layers } from 'lucide-react'
import { Navigate } from 'react-router-dom'

import { login as loginSchema } from '../../../../shared/contracts'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { user, login } = useAuth()

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  return (
    <main className="login">
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault()

          const input = loginSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)))

          if (!input.success) {
            setError('Enter a valid email and password.')
            return
          }

          setBusy(true)

          try {
            await login(input.data)
          } catch (err) {
            setError((err as Error).message)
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

        <TextField label="Work email" name="email" type="email" required autoComplete="username" />
        <TextField
          label="Password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
        />

        {error && <Alert severity="error">{error}</Alert>}

        <Button type="submit" variant="contained" disabled={busy}>
          Sign in
        </Button>
      </form>
    </main>
  )
}
