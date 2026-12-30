import { useState } from 'react'
import { Button, IconButton, InputAdornment, TextField } from '@mui/material'
import { Eye, EyeOff, Layers } from 'lucide-react'
import { Navigate } from 'react-router-dom'

import { login as loginSchema } from '../../../../shared/contracts'
import { useFormErrors } from '../hooks/useFormErrors'
import { formError } from '../utils/formError'
import { useAuth } from '../context/AuthContext'
import { useToastActions } from '../context/ToastContext'

export function LoginPage() {
  const { user, login } = useAuth()

  const { field, report } = useFormErrors()
  const { notify, close } = useToastActions()
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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
            close()
          } catch (err) {
            notify(formError(err))
            setBusy(false)
          }
        }}
      >
        <strong className="brand">
          <Layers />
          Salaries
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
          type={showPassword ? 'text' : 'password'}
          required
          autoComplete="current-password"
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    edge="end"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        <Button type="submit" variant="contained" disabled={busy}>
          Sign in
        </Button>
      </form>
    </main>
  )
}
