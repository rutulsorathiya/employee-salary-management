import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert, Button, LinearProgress, TablePagination } from '@mui/material'
import { Plus, Search } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { employeeQuery, toMinor, type Employee, type Page } from '../../../../shared/contracts'
import { api } from '../services/api'
import { money } from '../services/money'
import { Filters, useFilters } from '../components/Filters'
import { useReferences } from '../hooks/useReferences'

function SearchField() {
  const { params, update } = useFilters()
  const value = params.get('search') ?? ''
  const [draft, setDraft] = useState(value)
  useEffect(() => {
    setDraft(value)
  }, [value])
  useEffect(() => {
    if (draft === value) return
    const timer = setTimeout(() => update('search', draft.trim()), 300)
    return () => clearTimeout(timer)
  }, [draft, params])
  return (
    <label className="search">
      <Search size={18} />
      <input
        type="search"
        aria-label="Search employees"
        placeholder="Search name, code or email"
        maxLength={120}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
    </label>
  )
}
function Range() {
  const [params, set] = useSearchParams()
  const [error, show] = useState('')
  const field = (key: string, label: string) => (
    <input
      aria-label={label}
      placeholder={label}
      defaultValue={params.has(key) ? (Number(params.get(key)) / 100).toFixed(2) : ''}
      name={key}
    />
  )
  return (
    <form
      className="filters"
      onSubmit={(e) => {
        e.preventDefault()
        const next = new URLSearchParams(params)
        try {
          new FormData(e.currentTarget).forEach((value, key) =>
            value ? next.set(key, toMinor(String(value))) : next.delete(key),
          )
          next.delete('page')
          employeeQuery.parse(Object.fromEntries(next))
          show('')
          set(next)
        } catch {
          show('Enter a valid salary range.')
        }
      }}
    >
      {params.get('currency')}
      {field('minSalaryMinor', 'Minimum')}
      {field('maxSalaryMinor', 'Maximum')}
      <Button type="submit">Apply range</Button>
      {error}
    </form>
  )
}
export function EmployeesPage() {
  const { params, update } = useFilters()
  const query = params.toString()
  const refs = useReferences()
  const list = useQuery({
    queryKey: ['employees', query],
    queryFn: () => api<Page<Employee>>('employees?' + query),
  })
  const page = list.data?.pagination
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
          <SearchField />
          <Filters />
        </div>
        <div className="filters">
          <b>
            {page?.total.toLocaleString() ?? '…'} {page?.total === 1 ? 'employee' : 'employees'}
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
          {params.has('currency') && <Range key={params.get('currency')} />}
        </div>
        {list.isFetching && <LinearProgress />}
        {(list.error || refs.error) && (
          <Alert severity="error">{list.error?.message || refs.error?.message}</Alert>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {['Employee', 'Job title', 'Department', 'Country', 'Annual salary'].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.data?.data.map((e) => (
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
        {list.data && !list.data.data.length && (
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
