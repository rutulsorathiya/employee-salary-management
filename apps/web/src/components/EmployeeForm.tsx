import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, TextField } from '@mui/material'

import { EmployeeFormSkeleton } from './PageSkeletons'
import { currency, type Employee } from '../../../../shared/contracts'
import { useFormErrors } from '../hooks/useFormErrors'
import { useReferences } from '../hooks/useReferences'
import { parseNewEmployee, parseProfile } from '../schemas/employeeForms'
import { addEmployee, updateEmployee } from '../services/api/employeeService'
import { refreshEmployees } from '../services/queryClient'

export function EmployeeForm({ employee }: { employee?: Employee }) {
  const navigate = useNavigate()
  const refs = useReferences()

  const { field, report, notify, nativeField, errors } = useFormErrors()
  const [busy, setBusy] = useState(false)

  if (refs.error) return <Alert severity="error">{refs.error.message}</Alert>
  if (!refs.data) return <EmployeeFormSkeleton edit={Boolean(employee)} />

  return (
    <form
      noValidate
      className="panel form"
      onSubmit={async (event) => {
        event.preventDefault()

        const form = event.currentTarget
        const fields = Object.fromEntries(new FormData(form))

        setBusy(true)

        try {
          const saved = employee
            ? await updateEmployee(employee.id, parseProfile(fields, employee.version))
            : await addEmployee(parseNewEmployee(fields))

          await refreshEmployees()
          notify(employee ? 'Profile updated.' : 'Employee created.', 'success')
          navigate('/employees/' + saved.id, { replace: true })
        } catch (err) {
          report(err, form)
          setBusy(false)
        }
      }}
    >
      <h2>{employee ? 'Edit profile' : 'Add employee'}</h2>

      {!employee && <TextField required {...field('employeeCode')} label="Employee ID" />}
      <TextField required {...field('name')} label="Full name" defaultValue={employee?.name} />
      <TextField
        required
        type="email"
        {...field('email')}
        label="Work email"
        defaultValue={employee?.email}
      />
      <TextField
        required
        {...field('jobTitle')}
        label="Job title"
        defaultValue={employee?.jobTitle}
      />

      <label>
        Country
        <select required {...nativeField('country')} defaultValue={employee?.country || ''}>
          <option value="">Choose country</option>
          {refs.data.countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        {errors.country && (
          <span className="field-error" id="country-error">
            {errors.country}
          </span>
        )}
      </label>

      <label>
        Department
        <select
          required
          {...nativeField('departmentId')}
          defaultValue={employee?.departmentId || ''}
        >
          <option value="">Choose department</option>
          {refs.data.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        {errors.departmentId && (
          <span className="field-error" id="departmentId-error">
            {errors.departmentId}
          </span>
        )}
      </label>

      {!employee && (
        <>
          <label>
            Currency
            <select required {...nativeField('currency')} defaultValue="">
              <option value="">Choose currency</option>
              {currency.options.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            {errors.currency && (
              <span className="field-error" id="currency-error">
                {errors.currency}
              </span>
            )}
          </label>
          <TextField required {...field('salaryMinor')} label="Annual base salary" />
        </>
      )}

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
