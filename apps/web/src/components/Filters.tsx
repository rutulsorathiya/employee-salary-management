import { Button } from '@mui/material'

import { currency } from '../../../../shared/contracts'
import { useReferences } from '../hooks/useReferences'
import { useFilters } from '../hooks/useFilters'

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
