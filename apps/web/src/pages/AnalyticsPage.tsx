import { Alert } from '@mui/material'
import { Link } from 'react-router-dom'
import { Wallet } from 'lucide-react'

import { AnalyticsSkeleton } from '../components/PageSkeletons'
import { BarChart } from '../components/BarChart'
import { Filters } from '../components/Filters'
import { SalaryStats } from '../components/SalaryStats'
import { useAnalytics } from '../hooks/useAnalytics'
import { useFilters } from '../hooks/useFilters'
import { useReferences } from '../hooks/useReferences'
import { money } from '../utils/money'

export function AnalyticsPage() {
  const { params } = useFilters()
  const q = params.toString()
  const refs = useReferences()
  const result = useAnalytics(q)
  const loading = result.isLoading || refs.isLoading
  const data = loading ? undefined : result.data

  const countryName = (code?: string) =>
    refs.data?.countries.find((c) => c.code === code)?.name ?? code ?? ''

  const departmentName = (id?: string) =>
    refs.data?.departments.find((d) => d.id === id)?.name ?? id ?? ''

  const names =
    data?.departments
      .map((c) => ({ name: departmentName(c.departmentId), count: c.summary.headcount }))
      .sort((a, b) => b.count - a.count) ?? []

  const peak = Math.max(1, ...(data?.trends.map((row) => row.count) ?? []))

  return (
    <>
      <header>
        <div>
          <h1>Pay analytics</h1>
          <p>Annual base salaries in each employee’s currency.</p>
        </div>

        <Link to={'/employees?' + q}>View employees →</Link>
      </header>

      <Filters />
      {loading && <AnalyticsSkeleton />}
      {(refs.error || result.error) && (
        <Alert severity="error">{refs.error?.message || result.error?.message}</Alert>
      )}
      {data && (
        <>
          <section className="panel directory">
            <header>
              <h2>Salary by currency</h2>
            </header>

            {data.summary.headcount > 0 ? (
              <SalaryStats
                rows={data.summary.salaryByCurrency.map((m) => ({ label: m.currency, metrics: m }))}
              />
            ) : (
              <p className="empty">No employees match these filters.</p>
            )}
          </section>

          <div className="charts">
            <section className="panel">
              <h2>Headcount by department</h2>
              {names.length ? <BarChart rows={names} /> : <p>No matching departments.</p>}
            </section>

            <section className="panel">
              <h2>Salary distribution</h2>
              {data.distribution ? (
                <BarChart
                  rows={data.distribution.bands.map((b) => ({
                    name:
                      money(b.lowerInclusiveMinor, data.distribution!.currency) +
                      (b.upperExclusiveMinor
                        ? ' to under ' + money(b.upperExclusiveMinor, data.distribution!.currency)
                        : '+'),
                    count: b.count,
                  }))}
                />
              ) : (
                <div className="empty">
                  <Wallet />
                  <p>Select a currency to see salary bands.</p>
                </div>
              )}
            </section>
          </div>

          <section className="panel">
            <h2>Monthly salary revisions</h2>
            <p>
              Last 12 months in UTC, grouped by current employee attributes. Initial salaries are
              excluded.
            </p>
            <div className="revision-months">
              {data.trends.map(({ month, count }) => (
                <div key={month}>
                  <strong>{count.toLocaleString()}</strong>
                  <div className="month-track">
                    <div style={{ height: (100 * count) / peak + '%' }} />
                  </div>
                  <small>
                    {new Date(month + '-01T00:00:00Z').toLocaleDateString('en-US', {
                      month: 'short',
                      year: '2-digit',
                      timeZone: 'UTC',
                    })}
                  </small>
                </div>
              ))}
            </div>
          </section>
          {data.summary.headcount > 0 &&
            (['country', 'department'] as const).map((key) => (
              <section key={key} className="panel directory">
                <header>
                  <h2>Pay by {key}</h2>
                </header>

                <SalaryStats
                  rows={(key === 'country' ? data.countries : data.departments).flatMap((row) =>
                    row.summary.salaryByCurrency.map((metrics) => ({
                      label:
                        key === 'country'
                          ? countryName(row.country)
                          : departmentName(row.departmentId),
                      metrics,
                    })),
                  )}
                />
              </section>
            ))}
        </>
      )}
    </>
  )
}
