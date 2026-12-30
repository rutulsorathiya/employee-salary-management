import { useSearchParams } from 'react-router-dom'
import { Button } from '@mui/material'
import { currency } from '../../../../shared/contracts'
import { useReferences } from '../hooks/useReferences'

export function useFilters() {
  const [params, set] = useSearchParams()
  function update(key: string, value: string) {
    const copy = new URLSearchParams(params)
    if (key !== 'page') copy.delete('page')
    if (key === 'currency') {
      copy.delete('minSalaryMinor')
      copy.delete('maxSalaryMinor')
      if (copy.get('sortBy') === 'salaryMinor') copy.delete('sortBy')
    }
    if (value) copy.set(key, value)
    else copy.delete(key)
    set(copy, { replace: key === 'search' })
  }
  return { params, update, reset: () => set({}) }
}
export function Filters() {
  const { params, update, reset } = useFilters()
  const refs = useReferences()
  const select = (key: string) => ({
    value: params.get(key) ?? '',
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => update(key, e.target.value),
  })
  return (
    <div className="filters">
      <select aria-label="Country" {...select('country')}>
        <option value="">All countries</option>
        {refs.data?.countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
      <select aria-label="Department" {...select('departmentId')}>
        <option value="">All departments</option>
        {refs.data?.departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      <select aria-label="Currency" {...select('currency')}>
        <option value="">All currencies</option>
        {currency.options.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <select aria-label="Status" {...select('status')}>
        <option value="">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>
      <Button onClick={reset}>Reset</Button>
    </div>
  )
}
