import { Alert, Button } from '@mui/material'
import { Building2, Globe2, Users, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'

import { BarChart } from '../components/BarChart'
import { AnalyticsSkeleton } from '../components/PageSkeletons'
import { useDashboard } from '../hooks/useAnalytics'
import { money, salaryChange } from '../utils/money'

export function DashboardPage() {
  const { data, isLoading, error } = useDashboard()

  return (
    <>
      <header>
        <div>
          <h1>Dashboard</h1>
          <p>Workforce and annual payroll overview</p>
        </div>
        <div className="dashboard-actions">
          <Link to="/employees">Manage employees</Link>
          <Button
            component={Link}
            to="/employees/new"
            variant="contained"
            startIcon={<UserPlus size={18} />}
          >
            Add employee
          </Button>
        </div>
      </header>
      {isLoading && <AnalyticsSkeleton dashboard />}
      {error && <Alert severity="error">{error.message}</Alert>}
      {data && (
        <>
          <div className="cards">
            <article className="panel">
              <Users />
              <div>
                <small>Total employees</small>
                <strong>{(data.active + data.inactive).toLocaleString()}</strong>
              </div>
            </article>
            <article className="panel">
              <Building2 />
              <div>
                <small>Departments</small>
                <strong>{data.departments}</strong>
              </div>
            </article>
            <article className="panel">
              <Globe2 />
              <div>
                <small>Countries</small>
                <strong>{data.countries.length}</strong>
              </div>
            </article>
          </div>
          <div className="workforce">
            <Link to="/employees?status=ACTIVE">
              Active <b>{data.active.toLocaleString()}</b>
            </Link>
            <Link to="/employees?status=INACTIVE">
              Inactive <b>{data.inactive.toLocaleString()}</b>
            </Link>
          </div>
          <div className="charts">
            <section className="panel">
              <h2>Annual payroll</h2>
              <p>Active employees only</p>
              {data.payroll.map((row) => (
                <div className="pay-row" key={row.currency}>
                  <Link to={'/analytics?currency=' + row.currency}>{row.currency}</Link>
                  <strong>{money(row.totalMinor, row.currency)}</strong>
                </div>
              ))}
              {!data.payroll.length && <p>No active employees.</p>}
            </section>
            <section className="panel">
              <h2>Employees by country</h2>
              <p>All employment statuses</p>
              {data.countries.length ? (
                <BarChart rows={data.countries} />
              ) : (
                <p>No employees yet.</p>
              )}
            </section>
          </div>
          <section className="panel">
            <h2>Recent salary revisions</h2>
            {data.recent.map((row) => (
              <div className="recent-pay" key={row.id}>
                <div>
                  <Link to={'/employees/' + row.employeeId}>{row.name}</Link>
                  <p>{row.reason}</p>
                </div>
                <time dateTime={row.createdAt}>
                  {new Date(row.createdAt).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </time>
                <div>
                  <strong>{money(row.newSalaryMinor, row.currency)}</strong>
                  <p>
                    From {money(row.previousSalaryMinor, row.currency)} ({salaryChange(row)})
                  </p>
                </div>
              </div>
            ))}
            {!data.recent.length && <p>No salary revisions yet.</p>}
          </section>
        </>
      )}
    </>
  )
}
