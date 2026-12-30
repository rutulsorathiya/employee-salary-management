import { useState } from 'react'
import { Alert, Button, TextField } from '@mui/material'
import { Layers } from 'lucide-react'
import { login, type LoginResponse } from '../../../../shared/contracts'
import { api, client } from '../services/api'
export function LoginPage() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <main className="login">
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault()
          const input = login.safeParse(Object.fromEntries(new FormData(e.currentTarget)))
          if (!input.success) {
            setError('Enter a valid email and password.')
            return
          }
          setBusy(true)
          try {
            client.setQueryData(
              ['session'],
              await api<LoginResponse>('auth/login', 'POST', input.data),
            )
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
