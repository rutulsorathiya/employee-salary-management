import { Alert } from '@mui/material'
import { Link } from 'react-router-dom'
import { Users, Globe2, Wallet } from 'lucide-react'

import { AnalyticsSkeleton } from '../components/PageSkeletons'
import { BarChart } from '../components/BarChart'
import { Filters } from '../components/Filters'
import { SalaryStats } from '../components/SalaryStats'
import { useAnalytics } from '../hooks/useAnalytics'
import { useFilters } from '../hooks/useFilters'
import { useReferences } from '../hooks/useReferences'
import { money } from '../utils/money'

export function AnalyticsPage({ detail = false }: { detail?: boolean }) {
  const { params } = useFilters()
  const q = params.toString()
  const refs = useReferences()
  const result = useAnalytics(q, detail)
  const loading = result.isLoading || refs.isLoading
  const data = loading ? undefined : result.data

  const countryName = (code?: string) =>
    refs.data?.countries.find((c) => c.code === code)?.name ?? code ?? ''

  const departmentName = (id?: string) =>
    refs.data?.departments.find((d) => d.id === id)?.name ?? id ?? ''

  const names =
    data?.countries
      .map((c) => ({ name: countryName(c.country), count: c.summary.headcount }))
      .sort((a, b) => b.count - a.count) ?? []

  return (
    <>
      <header>
        <div>
          <h1>{detail ? 'Pay analytics' : 'Compensation overview'}</h1>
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
          <div className="cards">
            {(
              [
                [Users, 'Employees', data.summary.headcount.toLocaleString()],
                [Globe2, 'Countries', data.countries.length],
                [
                  Wallet,
                  'Currencies',
                  data.summary.headcount ? data.summary.salaryByCurrency.length : 0,
                ],
              ] as const
            ).map(([Icon, label, n]) => {
              return (
                <article key={String(label)} className="panel">
                  <Icon />

                  <div>
                    <small>{String(label)}</small>
                    <strong>{String(n)}</strong>
                  </div>
                </article>
              )
            })}
          </div>

          <section className="panel directory">
            <header>
              <h2>Salary by currency</h2>
              {!detail && <Link to={'/analytics?' + q}>Compare groups →</Link>}
            </header>

            {data.summary.salaryByCurrency.length ? (
              <SalaryStats
                rows={data.summary.salaryByCurrency.map((m) => ({ label: m.currency, metrics: m }))}
              />
            ) : (
              <p className="empty">No employees match these filters.</p>
            )}
          </section>

          <div className="charts">
            <section className="panel">
              <h2>Headcount by country</h2>
              {names.length ? <BarChart rows={names} /> : <p>No matching countries.</p>}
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

          {detail &&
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
