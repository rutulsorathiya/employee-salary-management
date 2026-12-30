import type { Metrics } from '../../../../shared/contracts'
import { money } from '../utils/money'

export function SalaryStats({ rows }: { rows: { label: string; metrics: Metrics }[] }) {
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
