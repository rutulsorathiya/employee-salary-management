import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert, Button, MenuItem, TextField } from '@mui/material'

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

  const { field, report, notify } = useFormErrors()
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

      <TextField
        select
        required
        {...field('country')}
        label="Country"
        defaultValue={employee?.country ?? ''}
      >
        {refs.data.countries.map((c) => (
          <MenuItem key={c.code} value={c.code}>
            {c.name}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        required
        {...field('departmentId')}
        label="Department"
        defaultValue={employee?.departmentId ?? ''}
      >
        {refs.data.departments.map((d) => (
          <MenuItem key={d.id} value={d.id}>
            {d.name}
          </MenuItem>
        ))}
      </TextField>

      {!employee && (
        <>
          <TextField select required {...field('currency')} label="Currency" defaultValue="">
            {currency.options.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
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
