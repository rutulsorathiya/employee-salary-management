import type { Employee } from '../../../../shared/contracts'

export function EmployeeStatus({ status }: { status: Employee['status'] }) {
  return (
    <span className="employee-status" data-status={status}>
      {status === 'ACTIVE' ? 'Active' : 'Inactive'}
    </span>
  )
}
