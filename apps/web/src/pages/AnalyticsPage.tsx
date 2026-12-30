import { Alert, LinearProgress } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Users, Globe2, Wallet } from 'lucide-react'
import type { Summary, Distribution, Metrics } from '../../../../shared/contracts'
import { Filters, useFilters } from '../components/Filters'
import { api } from '../services/api'
import { money } from '../services/money'
import { useReferences } from '../hooks/useReferences'
type Breakdown = { country?: string; departmentId?: string; summary: Summary }
function Stats({ rows }: { rows: { label: string; metrics: Metrics }[] }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {['Group', 'People', 'Total', 'Average', 'Median', 'Minimum', 'Maximum'].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, metrics: m }) => (
            <tr key={label + m.currency}>
              <td>
                <b>{label}</b>
              </td>
              <td>{m.headcount.toLocaleString()}</td>
              {[m.totalMinor, m.averageMinor, m.medianMinor, m.minMinor, m.maxMinor].map((n, i) => (
                <td key={i}>{money(n, m.currency)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
function Bars({ rows }: { rows: { name: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return rows.map((row) => (
    <div key={row.name} className="bar">
      <span>{row.name}</span>
      <b>{row.count.toLocaleString()}</b>
      <div>
        <i style={{ width: (row.count / max) * 100 + '%' }} />
      </div>
    </div>
  ))
}
export function AnalyticsPage({ detail = false }: { detail?: boolean }) {
  const { params } = useFilters()
  const q = params.toString()
  const refs = useReferences()
  const currency = params.get('currency')
  const result = useQuery({
    queryKey: ['analytics', q, detail],
    queryFn: async () => {
      const [summary, countries, departments, distribution] = await Promise.all([
        api<Summary>('analytics/summary?' + q),
        api<Breakdown[]>('analytics/countries?' + q),
        detail ? api<Breakdown[]>('analytics/departments?' + q) : [],
        currency ? api<Distribution>('analytics/distribution?' + q) : undefined,
      ])
      return { summary, countries, departments, distribution }
    },
  })
  const data = result.data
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
      {result.isFetching && <LinearProgress />}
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
              <Stats
                rows={data.summary.salaryByCurrency.map((m) => ({ label: m.currency, metrics: m }))}
              />
            ) : (
              <p className="empty">No employees match these filters.</p>
            )}
          </section>
          <div className="charts">
            <section className="panel">
              <h2>Headcount by country</h2>
              {names.length ? <Bars rows={names} /> : <p>No matching countries.</p>}
            </section>
            <section className="panel">
              <h2>Salary distribution</h2>
              {data.distribution ? (
                <Bars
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
                <Stats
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
