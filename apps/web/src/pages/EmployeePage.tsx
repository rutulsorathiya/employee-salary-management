import { useToast } from '../context/ToastContext'
import { Link, useParams } from 'react-router-dom'
import { Alert, Button } from '@mui/material'

import { EmployeeStatus } from '../components/EmployeeStatus'
import { EmployeeFormSkeleton, EmployeeSkeleton } from '../components/PageSkeletons'
import { profile } from '../../../../shared/contracts'
import { EmployeeForm } from '../components/EmployeeForm'
import { SalaryHistory } from '../components/SalaryHistory'
import { useEmployee } from '../hooks/useEmployees'
import { useReferences } from '../hooks/useReferences'
import { updateEmployee } from '../services/api/employeeService'
import { refreshEmployees } from '../services/queryClient'
import { formError } from '../utils/formError'
import { money } from '../utils/money'

export function EmployeePage({ edit = false }: { edit?: boolean }) {
  const { id } = useParams()
  const detail = useEmployee(id)
  const refs = useReferences()

  const notify = useToast()

  const employee = detail.data

  if (!id) return <EmployeeForm />
  if (detail.error) return <Alert severity="error">{detail.error.message}</Alert>

  if (!employee || refs.isLoading)
    return edit ? <EmployeeFormSkeleton edit /> : <EmployeeSkeleton />

  if (edit) return <EmployeeForm employee={employee} />

  const country = refs.data?.countries.find((c) => c.code === employee.country)?.name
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
                await updateEmployee(
                  employee.id,
                  profile.parse({
                    expectedVersion: employee.version,
                    status: active ? 'INACTIVE' : 'ACTIVE',
                  }),
                )

                await refreshEmployees()
                notify(active ? 'Employee deactivated.' : 'Employee reactivated.', 'success')
              } catch (err) {
                notify(formError(err))
              }
            }}
          >
            {active ? 'Deactivate' : 'Reactivate'}
          </Button>
        </div>
      </header>

      <div className="panel summary">
        {(
          [
            ['Role', employee.jobTitle],
            [
              'Department',
              refs.data?.departments.find((d) => d.id === employee.departmentId)?.name,
            ],
            ['Country', country ?? employee.country],
            ['Status', <EmployeeStatus status={employee.status} />],
            ['Annual base pay', money(employee.salaryMinor, employee.currency)],
          ] as const
        ).map(([key, value]) => (
          <div key={key}>
            <small>{key}</small>
            <b>{value}</b>
          </div>
        ))}
      </div>

      <SalaryHistory key={employee.id} employee={employee} />
    </>
  )
}
