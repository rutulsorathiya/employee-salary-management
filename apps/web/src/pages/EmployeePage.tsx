import { SalaryHistory } from '../components/SalaryHistory'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert, Button, LinearProgress, TextField } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { ZodError } from 'zod'
import {
  currency,
  createEmployee,
  profile,
  toMinor,
  type Employee,
} from '../../../../shared/contracts'
import { api, client } from '../services/api'
import { money } from '../services/money'
import { useReferences } from '../hooks/useReferences'

export async function refreshEmployees() {
  await Promise.all(
    ['employees', 'employee', 'history', 'analytics'].map((key) =>
      client.invalidateQueries({ queryKey: [key] }),
    ),
  )
}
export function message(error: unknown) {
  if (error instanceof ZodError)
    return error.issues.map((i) => i.path.join('.') + ' ' + i.message).join(' · ')
  return (error as Error).message
}
function EmployeeForm({ employee }: { employee?: Employee }) {
  const navigate = useNavigate()
  const refs = useReferences()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (refs.error) return <Alert severity="error">{refs.error.message}</Alert>
  if (!refs.data) return <LinearProgress />
  return (
    <form
      className="panel form"
      onSubmit={async (event) => {
        event.preventDefault()
        const fields = Object.fromEntries(new FormData(event.currentTarget))
        setBusy(true)
        try {
          const body = employee
            ? profile.parse({ ...fields, expectedVersion: employee.version })
            : createEmployee.parse({ ...fields, salaryMinor: toMinor(String(fields.salaryMinor)) })
          const saved = await api<Employee>(
            employee ? 'employees/' + employee.id : 'employees',
            employee ? 'PATCH' : 'POST',
            body,
          )
          await refreshEmployees()
          navigate('/employees/' + saved.id, { replace: true })
        } catch (err) {
          setError(message(err))
          setBusy(false)
        }
      }}
    >
      <h2>{employee ? 'Edit profile' : 'Add employee'}</h2>
      {!employee && <TextField required name="employeeCode" label="Employee ID" />}
      <TextField required name="name" label="Full name" defaultValue={employee?.name} />
      <TextField
        required
        type="email"
        name="email"
        label="Work email"
        defaultValue={employee?.email}
      />
      <TextField required name="jobTitle" label="Job title" defaultValue={employee?.jobTitle} />
      <label>
        Country
        <select required name="country" defaultValue={employee?.country || ''}>
          <option value="">Choose country</option>
          {refs.data.countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Department
        <select required name="departmentId" defaultValue={employee?.departmentId || ''}>
          <option value="">Choose department</option>
          {refs.data.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      {!employee && (
        <>
          <label>
            Currency
            <select required name="currency" defaultValue="">
              <option value="">Choose currency</option>
              {currency.options.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <TextField required name="salaryMinor" label="Annual base salary" />
        </>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      <div className="actions">
        <Button type="submit" variant="contained" disabled={busy}>
          {employee ? 'Save profile' : 'Create employee'}
        </Button>
        <Button component={Link} to={employee ? '/employees/' + employee.id : '/employees'}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
export function EmployeePage({ edit = false }: { edit?: boolean }) {
  const { id } = useParams()
  const detail = useQuery({
    queryKey: ['employee', id],
    queryFn: () => api<Employee>('employees/' + id),
    enabled: !!id,
  })
  const refs = useReferences()
  const [error, setError] = useState('')
  const employee = detail.data
  if (!id) return <EmployeeForm />
  if (detail.error) return <Alert severity="error">{detail.error.message}</Alert>
  if (!employee) return <LinearProgress />
  if (edit) return <EmployeeForm employee={employee} />
  const active = employee.status === 'ACTIVE'
  return (
    <>
      <Link to="/employees">← Employees</Link>
      <header>
        <div>
          <h1>{employee.name}</h1>
          <p>
            {employee.employeeCode} · {employee.email}
          </p>
        </div>
        <div className="actions">
          <Button component={Link} to={'/employees/' + id + '/edit'} variant="outlined">
            Edit profile
          </Button>
          <Button
            color={active ? 'error' : 'primary'}
            onClick={async () => {
              if (!confirm((active ? 'Deactivate ' : 'Reactivate ') + employee.name + '?')) return
              try {
                await api(
                  'employees/' + id,
                  'PATCH',
                  profile.parse({
                    expectedVersion: employee.version,
                    status: active ? 'INACTIVE' : 'ACTIVE',
                  }),
                )
                await refreshEmployees()
              } catch (err) {
                setError(message(err))
              }
            }}
          >
            {active ? 'Deactivate' : 'Reactivate'}
          </Button>
        </div>
      </header>
      {error && <Alert severity="error">{error}</Alert>}
      <div className="panel summary">
        {[
          ['Role', employee.jobTitle],
          ['Department', refs.data?.departments.find((d) => d.id === employee.departmentId)?.name],
          ['Country', employee.country],
          ['Status', employee.status],
          ['Annual base pay', money(employee.salaryMinor, employee.currency)],
        ].map(([key, value]) => (
          <div key={key}>
            <small>{key}</small>
            <b>{value}</b>
          </div>
        ))}
      </div>
      <SalaryHistory key={employee.id} employee={employee} refresh={refreshEmployees} />
    </>
  )
}
