import { Link } from 'react-router-dom'
import { Alert, Button, Skeleton, TablePagination } from '@mui/material'
import { ArrowDown, ArrowUp, ArrowUpDown, Plus } from 'lucide-react'

import { EmployeeStatus } from '../components/EmployeeStatus'
import { TableSkeletonRows } from '../components/PageSkeletons'
import { EmployeeSearch } from '../components/EmployeeSearch'
import { Filters } from '../components/Filters'
import { SalaryRange } from '../components/SalaryRange'
import { useEmployees } from '../hooks/useEmployees'
import { useFilters } from '../hooks/useFilters'
import { useReferences } from '../hooks/useReferences'
import { money } from '../utils/money'

export function EmployeesPage() {
  const { params, update, sort } = useFilters()
  const query = params.toString()
  const refs = useReferences()
  const list = useEmployees(query)
  const loading = list.isLoading || refs.isLoading
  const data = loading ? undefined : list.data
  const page = data?.pagination

  function sortableHeader(field: 'name' | 'salaryMinor', label: string) {
    const active = (params.get('sortBy') ?? 'name') === field
    const descending = params.get('sortOrder') === 'desc'
    const Icon = !active ? ArrowUpDown : descending ? ArrowDown : ArrowUp

    return (
      <th scope="col" aria-sort={active ? (descending ? 'descending' : 'ascending') : undefined}>
        <button
          type="button"
          className="column-sort"
          aria-label={'Sort by ' + label.toLowerCase()}
          onClick={() => sort(field)}
        >
          {label}
          <Icon size={16} aria-hidden="true" />
        </button>
      </th>
    )
  }

  return (
    <>
      <header>
        <div>
          <h1>Employees</h1>
          <p>Manage profiles and annual base salaries.</p>
        </div>

        <Button
          variant="contained"
          component={Link}
          to="/employees/new"
          startIcon={<Plus size={17} />}
        >
          Add employee
        </Button>
      </header>

      <section className="panel directory">
        <div className="filters">
          <EmployeeSearch />
          <Filters />
        </div>

        <div className="filters">
          <b>
            {loading ? (
              <Skeleton width={118} height={24} />
            ) : (
              page && (
                <>
                  {page.total.toLocaleString()} {page.total === 1 ? 'employee' : 'employees'}
                </>
              )
            )}
          </b>
          {params.has('currency') && <SalaryRange key={params.get('currency')} />}
        </div>

        {(list.error || refs.error) && (
          <Alert severity="error">{list.error?.message || refs.error?.message}</Alert>
        )}

        <div className="scroll">
          <table aria-label="Employees" aria-busy={loading}>
            <thead>
              <tr>
                {sortableHeader('name', 'Employee name')}
                <th scope="col">Job title</th>
                <th scope="col">Department</th>
                <th scope="col">Country</th>
                <th scope="col">Status</th>
                {params.has('currency') ? (
                  sortableHeader('salaryMinor', 'Annual salary')
                ) : (
                  <th scope="col">Annual salary</th>
                )}
              </tr>
            </thead>

            <tbody>
              {loading && <TableSkeletonRows columns={6} rows={8} employee />}
              {data?.data.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link to={'/employees/' + e.id}>{e.name}</Link>
                    <small>
                      {e.employeeCode} · {e.email}
                    </small>
                  </td>
                  <td>{e.jobTitle}</td>
                  <td>
                    <span className="pill">
                      {refs.data?.departments.find((d) => d.id === e.departmentId)?.name}
                    </span>
                  </td>
                  <td>{refs.data?.countries.find((c) => c.code === e.country)?.name}</td>
                  <td>
                    <EmployeeStatus status={e.status} />
                  </td>
                  <td>
                    <b>{money(e.salaryMinor, e.currency)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data && !data.data.length && (
          <p className="empty">No employees found. Reset filters to start again.</p>
        )}
        {page && (
          <TablePagination
            component="div"
            count={page.total}
            page={page.page - 1}
            rowsPerPage={page.limit}
            rowsPerPageOptions={[10, 25, 50]}
            slotProps={{
              select: {
                MenuProps: {
                  anchorOrigin: { vertical: 'top', horizontal: 'left' },
                  transformOrigin: { vertical: 'bottom', horizontal: 'left' },
                },
              },
            }}
            onPageChange={(_, n) => update('page', String(n + 1))}
            onRowsPerPageChange={(e) => update('limit', String(e.target.value))}
          />
        )}
      </section>
    </>
  )
}
