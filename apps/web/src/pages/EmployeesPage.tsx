import { Link } from 'react-router-dom'
import { Alert, Button, Skeleton, TablePagination } from '@mui/material'
import { Plus } from 'lucide-react'

import { TableSkeletonRows } from '../components/PageSkeletons'
import { EmployeeSearch } from '../components/EmployeeSearch'
import { Filters } from '../components/Filters'
import { SalaryRange } from '../components/SalaryRange'
import { useEmployees } from '../hooks/useEmployees'
import { useFilters } from '../hooks/useFilters'
import { useReferences } from '../hooks/useReferences'
import { money } from '../utils/money'

export function EmployeesPage() {
  const { params, update } = useFilters()
  const query = params.toString()
  const refs = useReferences()
  const list = useEmployees(query)
  const loading = list.isLoading || refs.isLoading
  const data = loading ? undefined : list.data
  const page = data?.pagination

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
          <select
            aria-label="Sort by"
            value={params.get('sortBy') ?? 'name'}
            onChange={(e) => update('sortBy', e.target.value)}
          >
            <option value="name">Name</option>
            <option value="employeeCode">Employee ID</option>
            {params.has('currency') && <option value="salaryMinor">Salary</option>}
          </select>
          <Button
            onClick={() => update('sortOrder', params.get('sortOrder') === 'desc' ? 'asc' : 'desc')}
          >
            {params.get('sortOrder') === 'desc' ? 'Descending' : 'Ascending'}
          </Button>
          {params.has('currency') && <SalaryRange key={params.get('currency')} />}
        </div>

        {(list.error || refs.error) && (
          <Alert severity="error">{list.error?.message || refs.error?.message}</Alert>
        )}

        <div className="scroll">
          <table aria-label="Employees" aria-busy={loading}>
            <thead>
              <tr>
                {['Employee', 'Job title', 'Department', 'Country', 'Annual salary'].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading && <TableSkeletonRows columns={5} rows={8} employee />}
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
            onPageChange={(_, n) => update('page', String(n + 1))}
            onRowsPerPageChange={(e) => update('limit', e.target.value)}
          />
        )}
      </section>
    </>
  )
}
