import { createContext, useContext, useState, type ReactNode } from 'react'
import { Alert, Portal, Snackbar } from '@mui/material'

type Severity = 'success' | 'error'
type Notify = (message: string, severity?: Severity) => void
const ToastContext = createContext<Notify | null>(null)

export function useToast() {
  const notify = useContext(ToastContext)

  if (!notify) throw new Error('useToast requires ToastProvider')

  return notify
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; severity: Severity; id: number } | null>(
    null,
  )

  const notify: Notify = (message, severity = 'error') => {
    setToast((previous) => ({ message, severity, id: (previous?.id ?? 0) + 1 }))
  }

  const close = () => setToast(null)

  return (
    <ToastContext.Provider value={notify}>
      {children}
      {toast && (
        <Portal>
          <Snackbar
            key={toast.id}
            open
            autoHideDuration={toast.severity === 'error' ? 6000 : 3500}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            onClose={(_, reason) => {
              if (reason !== 'clickaway') close()
            }}
          >
            <Alert
              severity={toast.severity}
              variant="filled"
              onClose={close}
              role={toast.severity === 'error' ? 'alert' : 'status'}
            >
              {toast.message}
            </Alert>
          </Snackbar>
        </Portal>
      )}
    </ToastContext.Provider>
  )
}
