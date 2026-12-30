import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, LinearProgress, TextField } from '@mui/material'

import { currency, type Employee } from '../../../../shared/contracts'
import { useReferences } from '../hooks/useReferences'
import { parseNewEmployee, parseProfile } from '../schemas/employeeForms'
import { addEmployee, updateEmployee } from '../services/api/employeeService'
import { refreshEmployees } from '../services/queryClient'
import { formError } from '../utils/formError'

export function EmployeeForm({ employee }: { employee?: Employee }) {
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
          const saved = employee
            ? await updateEmployee(employee.id, parseProfile(fields, employee.version))
            : await addEmployee(parseNewEmployee(fields))

          await refreshEmployees()
          navigate('/employees/' + saved.id, { replace: true })
        } catch (err) {
          setError(formError(err))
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
