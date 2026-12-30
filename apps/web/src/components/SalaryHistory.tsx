import { useState } from 'react'
import { Button, Dialog, Alert, TextField, LinearProgress } from '@mui/material'

import type { Employee } from '../../../../shared/contracts'
import { useAuth } from '../context/AuthContext'
import { useSalaryHistory } from '../hooks/useEmployees'
import { parseRevision } from '../schemas/employeeForms'
import { ApiError } from '../services/api/apiClient'
import { reviseSalary } from '../services/api/employeeService'
import { refreshEmployees } from '../services/queryClient'
import { money, salaryChange } from '../utils/money'

export function SalaryHistory({ employee }: { employee: Employee }) {
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)

  const history = useSalaryHistory(employee.id, page)
  const { user: actor } = useAuth()

  return (
    <section className="panel">
      <header>
        <h2>Salary history</h2>
        <Button
          variant="contained"
          onClick={() => {
            setOpen(true)
            setError('')
            setStale(false)
          }}
        >
          Revise salary
        </Button>
      </header>

      {history.isLoading && <LinearProgress />}
      {history.error && <Alert severity="error">{history.error.message}</Alert>}

      <div className="scroll">
        <table>
          <thead>
            <tr>
              {['Date (UTC)', 'Changed by', 'Reason', 'Previous', 'New salary', 'Change'].map(
                (h) => (
                  <th key={h}>{h}</th>
                ),
              )}
            </tr>
          </thead>

          <tbody>
            {history.data?.data.map((row) => (
              <tr key={row.id}>
                <td>{row.createdAt.slice(0, 16).replace('T', ' ')}</td>
                <td>
                  {!row.changedBy
                    ? 'System'
                    : actor?.id === row.changedBy
                      ? actor?.name
                      : row.changedBy}
                </td>
                <td>{row.reason}</td>
                <td>{money(row.previousSalaryMinor, row.currency)}</td>
                <td>
                  <b>{money(row.newSalaryMinor, row.currency)}</b>
                </td>
                <td>{salaryChange(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {history.data && history.data.pagination.totalPages > 1 && (
        <>
          <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          {page}
          <Button
            disabled={page >= history.data.pagination.totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </>
      )}

      <Dialog open={open} onClose={() => !busy && setOpen(false)} aria-labelledby="revision">
        <form
          className="form panel"
          onSubmit={async (e) => {
            e.preventDefault()

            const values = new FormData(e.currentTarget)

            setBusy(true)

            try {
              await reviseSalary(employee.id, parseRevision(values, employee.version))

              setPage(1)
              await refreshEmployees()

              setOpen(false)
            } catch (err) {
              setStale(err instanceof ApiError && err.status === 409)
              setError(
                err instanceof ApiError
                  ? err.message
                  : 'Enter a valid salary and a reason (up to 500 characters).',
              )
            } finally {
              setBusy(false)
            }
          }}
        >
          <h2 id="revision">Revise salary</h2>

          <p>
            {employee.name} · Current annual pay {money(employee.salaryMinor, employee.currency)}
          </p>

          <TextField
            required
            label={'New annual salary (' + employee.currency + ')'}
            name="salary"
          />

          <TextField required label="Reason" name="reason" multiline rows={2} />

          {error && <Alert severity="error">{error}</Alert>}

          <div className="actions">
            {stale ? (
              <Button
                type="button"
                key="refresh"
                onClick={async () => {
                  await refreshEmployees()
                  setStale(false)
                  setError('')
                }}
              >
                Refresh and review
              </Button>
            ) : (
              <Button variant="contained" disabled={busy} type="submit">
                Save revision
              </Button>
            )}
            <Button type="button" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Dialog>
    </section>
  )
}
