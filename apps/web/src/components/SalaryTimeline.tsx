import { ArrowRight } from 'lucide-react'

import type { Revision } from '../../../../shared/contracts'
import { useAuth } from '../context/AuthContext'
import { money, salaryChange } from '../utils/money'
import '../styles/salaryTimeline.css'

const timestamp = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

export function SalaryTimeline({ entries }: { entries: Revision[] }) {
  const { user } = useAuth()

  return (
    <ol className="salary-timeline" aria-label="Salary history">
      {entries.map((entry) => {
        const { previousSalaryMinor, newSalaryMinor, currency, changedBy } = entry
        const change = salaryChange(entry)
        const author = changedBy === user?.id ? user.name : (changedBy ?? 'System')

        return (
          <li key={entry.id}>
            <div>
              <h3>{entry.reason}</h3>
              <p>
                <time dateTime={entry.createdAt}>
                  {timestamp.format(new Date(entry.createdAt))} UTC
                </time>
                {' by '}
                {author}
              </p>
            </div>
            <div className="salary-amounts">
              {previousSalaryMinor !== null && (
                <span className="previous-pay">
                  {money(previousSalaryMinor, currency)}
                  <ArrowRight size={16} aria-label="changed to" />
                </span>
              )}
              <strong>{money(newSalaryMinor, currency)}</strong>
              {change !== 'N/A' && (
                <span className={change.startsWith('+') ? 'increase' : 'decrease'}>{change}</span>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
