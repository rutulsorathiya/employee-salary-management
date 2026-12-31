import { Skeleton } from '@mui/material'
import { matchPath, useLocation } from 'react-router-dom'

type TableSkeletonProps = {
  columns: number
  rows: number
  employee?: boolean
}

export function TableSkeletonRows({ columns, rows, employee = false }: TableSkeletonProps) {
  return Array.from({ length: rows }, (_, row) => (
    <tr key={row} aria-hidden="true">
      {Array.from({ length: columns }, (_, col) => (
        <td key={col}>
          <Skeleton
            width={col === 0 ? 115 : 76 + ((row + col) % 3) * 12}
            height={21}
            sx={{ ml: col === columns - 1 ? 'auto' : 0 }}
          />
          {employee && col === 0 && <Skeleton width={184} height={22} />}
        </td>
      ))}
    </tr>
  ))
}

function TableSkeleton({ columns, rows, employee }: TableSkeletonProps) {
  return (
    <div className="scroll" aria-hidden="true">
      <table>
        <thead>
          <tr>
            {Array.from({ length: columns }, (_, i) => (
              <th key={i}>
                <Skeleton height={18} width={72} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <TableSkeletonRows columns={columns} rows={rows} employee={employee} />
        </tbody>
      </table>
    </div>
  )
}

export function AnalyticsSkeleton({ dashboard = false }: { dashboard?: boolean }) {
  return (
    <div role="status" aria-label={dashboard ? 'Loading dashboard' : 'Loading analytics'}>
      {dashboard && (
        <div className="cards">
          {[90, 76, 84].map((width) => (
            <article className="panel" key={width}>
              <Skeleton
                variant="rounded"
                sx={{ width: { xs: 40, md: 52 }, height: { xs: 40, md: 52 } }}
              />
              <div>
                <Skeleton width={width} height={24} />
                <Skeleton width={60} height={34} />
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="panel directory">
        <header>
          <Skeleton width={175} height={30} />
        </header>
        <TableSkeleton rows={4} columns={7} />
      </section>

      <div className="charts">
        {[
          [90, 72, 63, 48, 29],
          [22, 58, 85, 64, 32],
        ].map((widths) => (
          <section className="panel" key={widths[0]}>
            <Skeleton width="50%" height={30} />
            {widths.map((width) => (
              <div className="bar" key={width}>
                <Skeleton width={98} height={21} />
                <Skeleton width={32} height={21} />
                <Skeleton
                  variant="rounded"
                  width={width + '%'}
                  height={9}
                  sx={{ gridColumn: 'span 2' }}
                />
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  )
}

export function EmployeeFormSkeleton({ edit = false }: { edit?: boolean }) {
  return (
    <div className="panel form" role="status" aria-label="Loading employee form">
      <Skeleton width={160} height={30} />
      {Array.from({ length: edit ? 5 : 7 }, (_, i) => (
        <Skeleton key={i} variant="rounded" height={40} />
      ))}
      <Skeleton variant="rounded" width={144} height={36} />
    </div>
  )
}

function HeadingSkeleton() {
  return (
    <header>
      <div>
        <Skeleton width={230} height={44} />
        <Skeleton width={190} height={23} />
      </div>
      <Skeleton variant="rounded" width={145} height={36} />
    </header>
  )
}

export function SalaryTimelineSkeleton() {
  return (
    <ol className="salary-timeline" aria-label="Salary history" aria-busy="true">
      {[1, 2, 3].map((key) => (
        <li key={key} aria-hidden="true">
          <div>
            <Skeleton width={156} height={24} />
            <Skeleton width="90%" height={20} />
          </div>
          <Skeleton width={180} height={32} sx={{ maxWidth: '100%' }} />
        </li>
      ))}
    </ol>
  )
}

export function EmployeeSkeleton() {
  return (
    <>
      <Skeleton width={112} height={24} />
      <HeadingSkeleton />
      <div className="panel summary" role="status" aria-label="Loading employee">
        {[108, 124, 74, 88, 116].map((width) => (
          <div key={width}>
            <Skeleton width={72} height={22} />
            <Skeleton width={width} height={24} />
          </div>
        ))}
      </div>
      <section className="panel salary-history">
        <header>
          <Skeleton width={154} height={36} />
          <Skeleton variant="rounded" width={120} height={36} />
        </header>
        <SalaryTimelineSkeleton />
      </section>
    </>
  )
}

export function RouteSkeleton() {
  const { pathname } = useLocation()

  if (matchPath('/employees/new', pathname)) return <EmployeeFormSkeleton />
  if (matchPath('/employees/:id/edit', pathname)) return <EmployeeFormSkeleton edit />
  if (matchPath('/employees/:id', pathname)) return <EmployeeSkeleton />

  const directory = matchPath('/employees', pathname)

  return (
    <>
      <HeadingSkeleton />
      {pathname === '/dashboard' ? (
        <AnalyticsSkeleton dashboard />
      ) : directory ? (
        <section className="panel directory" role="status" aria-label="Loading employees">
          <div className="filters">
            <Skeleton variant="rounded" width="80%" height={40} />
          </div>
          <div className="filters">
            <Skeleton variant="rounded" width="40%" height={40} />
          </div>
          <TableSkeleton columns={6} rows={8} employee />
        </section>
      ) : (
        <>
          <div className="filters">
            <Skeleton variant="rounded" width="55%" height={40} />
          </div>
          <AnalyticsSkeleton />
        </>
      )}
    </>
  )
}

export function SessionSkeleton() {
  const { pathname } = useLocation()

  if (matchPath('/login', pathname)) {
    return (
      <main className="login">
        <div className="panel" role="status" aria-label="Loading sign in">
          <Skeleton width={96} height={30} />
          <Skeleton width={170} height={45} />
          <Skeleton width="92%" height={24} />
          <Skeleton variant="rounded" height={40} />
          <Skeleton variant="rounded" height={40} />
          <Skeleton variant="rounded" height={36} />
        </div>
      </main>
    )
  }

  return (
    <div className="app-shell">
      <div className="sidebar-placeholder" aria-hidden="true">
        <Skeleton
          variant="rounded"
          width={140}
          height={26}
          sx={{ bgcolor: 'rgba(255,255,255,0.16)' }}
        />
      </div>
      <main className="workspace">
        <RouteSkeleton />
      </main>
    </div>
  )
}
