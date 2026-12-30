export function money(minor: string | null, code: string) {
  if (minor === null) return '—'
  const raw = BigInt(minor)
  const units = (raw / 100n).toLocaleString(code === 'INR' ? 'en-IN' : 'en-US')
  const cents = raw % 100n
  return code + ' ' + units + (cents ? '.' + String(cents).padStart(2, '0') : '')
}
