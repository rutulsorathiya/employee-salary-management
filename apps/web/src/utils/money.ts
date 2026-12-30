import type { Revision } from '../../../../shared/contracts.ts'

export function money(minor: string | null, code: string) {
  if (minor === null) return '—'

  const raw = BigInt(minor)
  const units = (raw / 100n).toLocaleString(code === 'INR' ? 'en-IN' : 'en-US')
  const cents = raw % 100n

  return code + ' ' + units + (cents ? '.' + String(cents).padStart(2, '0') : '')
}

export function salaryChange(row: Pick<Revision, 'previousSalaryMinor' | 'newSalaryMinor'>) {
  if (!row.previousSalaryMinor || row.previousSalaryMinor === '0') return 'N/A'

  const old = BigInt(row.previousSalaryMinor)
  const diff = BigInt(row.newSalaryMinor) - old
  const hundredths = ((diff < 0n ? -diff : diff) * 10000n + old / 2n) / old

  return (
    (diff < 0n ? '−' : '+') +
    hundredths / 100n +
    '.' +
    String(hundredths % 100n).padStart(2, '0') +
    '%'
  )
}
